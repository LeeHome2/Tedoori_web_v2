import { NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import type { Project } from '@/data/projects';
import type { ProjectRow, ProjectDetails } from '@/types/database';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';

// This endpoint varies by authentication and must always return current data.
export const revalidate = 0;

async function getAuthenticatedClient() {
  const cookieStore = await cookies();
  const token = cookieStore.get('admin_token');
  if (token?.value === 'authenticated') {
    return createAdminClient();
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) return supabase;
  
  return null;
}

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get('admin_token');
  const isAdmin = token?.value === 'authenticated';

  let supabase;
  if (isAdmin) {
    supabase = createAdminClient();
  } else {
    supabase = await createClient();
  }

  let isAuth = isAdmin;
  if (!isAuth) {
    const { data: { user } } = await supabase.auth.getUser();
    isAuth = !!user;
  }

  let query = supabase
    .from('projects')
    .select('*')
    .order('display_order', { ascending: true });

  // Filter by visibility if not authenticated
  // If we are admin, we want to see everything, but 'adminMode' toggle in UI handles filtering too.
  // However, the API should return all projects if the user is an admin, regardless of 'adminMode' UI state.
  // The frontend will filter 'private' ones if adminMode is OFF.
  if (!isAuth) {
    query = query.neq('is_visible', 'private'); // Show public and team (if team logic exists) or just public?
    // Based on user request: "private mode hidden even for admin in production" -> this implies a bug in isAuth detection
    // Usually:
    // User (Anon): is_visible = 'public'
    // Admin: All
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Transform database format to frontend format
  const projects = (data || []).map((row: ProjectRow) => {
    const project = {
      id: row.id,
      title: row.title,
      slug: row.slug,
      imageUrl: row.image_url,
      link: `/projet/${row.id}`,
      details: row.details || {},
      galleryImages: row.gallery_images || [],
      isVisible: row.is_visible,
      // Extract layout and content info from details
      cardWidth: row.details?.cardWidth,
      cardHeight: row.details?.cardHeight,
      cardPaddingBottom: row.details?.cardPaddingBottom,
      lockedAspectRatio: row.details?.lockedAspectRatio,
      galleryWidthRatio: row.details?.galleryWidthRatio,
      type: row.details?.type || 'project',
      videoId: row.details?.videoId,
      content: row.details?.content,
      memoStyle: row.details?.memoStyle,
      linkedPage: row.details?.linkedPage,
      linkedItemId: row.details?.linkedItemId,
      showId: row.details?.showId,
      showTitle: row.details?.showTitle,
      background: row.details?.background,
      hasDetailLink: row.details?.hasDetailLink,
      descriptionBlocks: row.details?.descriptionBlocks || [],
    };

    if (row.id === '777') {
      console.log('[API GET] Project 777 galleryWidthRatio:', project.galleryWidthRatio);
    }

    return project;
  });

  const response = NextResponse.json(projects);
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export async function POST(request: Request) {
  const supabase = await getAuthenticatedClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const newProject: Project = await request.json();

  // Validation
  if (!newProject.id || !newProject.title) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  // Auto-generate slug if not provided
  if (!newProject.slug) {
    // Simple slugify: lowercase, replace spaces with hyphens
    let slug = newProject.title.trim().toLowerCase().replace(/\s+/g, '-');
    
    // Remove characters that might cause issues in URLs (slash, question mark, hash, etc)
    slug = slug.replace(/[#?&/\\%]/g, '');

    // If slug became empty (e.g. title was only symbols), fallback to ID
    if (!slug) {
        slug = newProject.id;
    }
    
    newProject.slug = slug;
  }

  // Always generate link from id (id-based routing)
  newProject.link = `/projet/${newProject.id}`;

  // Initialize empty details and galleryImages
  if (!newProject.details) {
    newProject.details = {
      year: new Date().getFullYear().toString(),
      location: "",
      client: "",
      mandataire: "",
      program: "",
      area: "",
      cost: "",
      mission: "",
      status: "",
      photographer: ""
    };
  }
  
  // Inject layout and content info into details for storage
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (newProject as any).details = {
      ...newProject.details,
      cardWidth: newProject.cardWidth,
      cardHeight: newProject.cardHeight,
      cardPaddingBottom: newProject.cardPaddingBottom,
      lockedAspectRatio: newProject.lockedAspectRatio,
      galleryWidthRatio: newProject.galleryWidthRatio,
      type: newProject.type,
      videoId: newProject.videoId,
      // Only set content if it's provided (not undefined)
      ...(newProject.content !== undefined && { content: newProject.content }),
      memoStyle: newProject.memoStyle,
      linkedPage: newProject.linkedPage,
      linkedItemId: newProject.linkedItemId,
      showId: newProject.showId,
      showTitle: newProject.showTitle,
      hasDetailLink: newProject.hasDetailLink,
      descriptionBlocks: newProject.descriptionBlocks,
  } as ProjectDetails;

  if (!newProject.galleryImages) {
    newProject.galleryImages = [];
  }

  // Get the highest display_order
  const { data: maxOrderData } = await supabase
    .from('projects')
    .select('display_order')
    .order('display_order', { ascending: false })
    .limit(1);

  const nextOrder = maxOrderData && maxOrderData.length > 0 ? maxOrderData[0].display_order + 1 : 0;

  // Insert into database
  const { data, error } = await supabase
    .from('projects')
    .insert({
      id: newProject.id,
      title: newProject.title,
      slug: newProject.slug,
      image_url: newProject.imageUrl,
      link: newProject.link,
      details: newProject.details,
      gallery_images: newProject.galleryImages,
      is_visible: newProject.isVisible || 'public',
      display_order: nextOrder,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Transform back to frontend format
  const savedProject = {
    id: data.id,
    title: data.title,
    slug: data.slug,
    imageUrl: data.image_url,
    link: data.link,
    details: data.details,
    galleryImages: data.gallery_images,
    isVisible: data.is_visible,
    cardWidth: data.details?.cardWidth,
    cardHeight: data.details?.cardHeight,
    cardPaddingBottom: data.details?.cardPaddingBottom,
    lockedAspectRatio: data.details?.lockedAspectRatio,
    galleryWidthRatio: data.details?.galleryWidthRatio,
    type: data.details?.type || 'project',
    videoId: data.details?.videoId,
    content: data.details?.content,
    memoStyle: data.details?.memoStyle,
    linkedPage: data.details?.linkedPage,
    linkedItemId: data.details?.linkedItemId,
    showId: data.details?.showId,
    showTitle: data.details?.showTitle,
    background: data.details?.background,
    hasDetailLink: data.details?.hasDetailLink,
    descriptionBlocks: data.details?.descriptionBlocks || [],
  };

  // 캐시 무효화 - 홈페이지와 프로젝트 페이지
  revalidatePath('/');
  revalidatePath('/projet/[id]', 'page');

  return NextResponse.json(savedProject);
}

export async function PUT(request: Request) {
  const supabase = await getAuthenticatedClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();

  // Check if it's a reorder operation (array of projects)
  if (Array.isArray(body)) {
    // Batch update display orders using PostgreSQL RPC function
    // This replaces N+1 queries (100 updates for 100 projects) with a single batch operation
    const updates = body.map((project: Project, index: number) => ({
      id: project.id,
      display_order: index,
    }));

    // Call the batch update RPC function
    const { error } = await supabase
      .rpc('batch_update_project_orders', {
        project_data: updates
      });

    if (error) {
      console.error('[Batch Update Error]', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // 순서 변경 후 캐시 무효화
    revalidatePath('/');

    return NextResponse.json({ success: true });
  }

  // Single project update
  const { originalId, ...projectData } = body;
  const project: Project = projectData;
  const targetId = originalId || project.id;

  console.log('[API PUT] Received galleryWidthRatio:', project.galleryWidthRatio);

  // Inject layout and content info into details for storage
  // Ensure we preserve existing details if any
  const detailsToSave = {
      ...(project.details || {}),
      ...(project.background !== undefined && { background: project.background }),
      cardWidth: project.cardWidth,
      cardHeight: project.cardHeight,
      cardPaddingBottom: project.cardPaddingBottom,
      lockedAspectRatio: project.lockedAspectRatio,
      galleryWidthRatio: project.galleryWidthRatio,
      type: project.type,
      videoId: project.videoId,
      // Only update content if it's provided (not undefined)
      ...(project.content !== undefined && { content: project.content }),
      memoStyle: project.memoStyle,
      linkedPage: project.linkedPage,
      linkedItemId: project.linkedItemId,
      descriptionBlocks: project.descriptionBlocks,
      showId: project.showId,
      showTitle: project.showTitle,
      hasDetailLink: project.hasDetailLink,
  };

  console.log('[API PUT] detailsToSave.galleryWidthRatio:', detailsToSave.galleryWidthRatio);

  const { data, error } = await supabase
    .from('projects')
    .update({
      id: project.id,
      title: project.title,
      slug: project.slug,
      image_url: project.imageUrl,
      link: `/projet/${project.id}`,
      details: detailsToSave,
      gallery_images: project.galleryImages,
      is_visible: project.isVisible,
    })
    .eq('id', targetId)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }

  // Transform back to frontend format
  const updatedProject = {
    id: data.id,
    title: data.title,
    slug: data.slug,
    imageUrl: data.image_url,
    link: data.link,
    details: data.details,
    galleryImages: data.gallery_images,
    isVisible: data.is_visible,
    cardWidth: data.details?.cardWidth,
    cardHeight: data.details?.cardHeight,
    cardPaddingBottom: data.details?.cardPaddingBottom,
    lockedAspectRatio: data.details?.lockedAspectRatio,
    galleryWidthRatio: data.details?.galleryWidthRatio,
    type: data.details?.type || 'project',
    videoId: data.details?.videoId,
    content: data.details?.content,
    memoStyle: data.details?.memoStyle,
    linkedPage: data.details?.linkedPage,
    linkedItemId: data.details?.linkedItemId,
    showId: data.details?.showId,
    showTitle: data.details?.showTitle,
    background: data.details?.background,
    hasDetailLink: data.details?.hasDetailLink,
    descriptionBlocks: data.details?.descriptionBlocks || [],
  };

  // 캐시 무효화
  revalidatePath('/');
  revalidatePath(`/projet/${data.id}`);
  if (originalId && originalId !== data.id) {
    revalidatePath(`/projet/${originalId}`);
  }

  return NextResponse.json(updatedProject);
}

export async function DELETE(request: Request) {
  const supabase = await getAuthenticatedClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'Missing ID' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('projects')
    .delete()
    .eq('id', id)
    .select();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data || data.length === 0) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  // 캐시 무효화
  revalidatePath('/');

  return NextResponse.json({ success: true });
}


// Only change placement. Never send the lightweight home card as a full project update.
export async function PATCH(request: Request) {
  const supabase = await getAuthenticatedClient();
  if (!supabase) return NextResponse.json({error:'Unauthorized'}, {status:401});
  const { id, background } = await request.json();
  if (typeof id !== 'string' || (background !== null && (!background ||
      ![background.x,background.y,background.w,background.h].every(Number.isFinite) ||
      background.x < 0 || background.y < 0 || background.w <= 0 || background.h <= 0 ||
      background.x + background.w > 1.000001 || background.y + background.h > 1.000001))) {
    return NextResponse.json({error:'Invalid placement'}, {status:400});
  }
  const {data} = await supabase.from('projects').select('details,updated_at').eq('id',id).single();
  if (!data) return NextResponse.json({error:'Not found'}, {status:404});
  if (background && data.details?.hasDetailLink !== false && !data.details?.background)
    return NextResponse.json({error:'Linked project'}, {status:400});
  const details = {...data.details};
  if (background) {
    const {x,y,w,h} = background;
    details.background = {x,y,w,h};
  } else delete details.background;
  let query = supabase.from('projects').update({details}).eq('id',id);
  if (data.updated_at) query = query.eq('updated_at',data.updated_at);
  const {error} = await query.select('id').single();
  if (error) return NextResponse.json({error:'Update failed'}, {status:409});
  revalidatePath('/');
  return NextResponse.json({success:true});
}
