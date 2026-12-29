export interface ProjectDetail {
  year: string;
  location: string;
  client: string;
  mandataire: string;
  partners?: string;
  team?: string;
  program: string;
  area: string;
  cost: string;
  mission: string;
  status: string;
  photographer: string;
  content?: string;
  galleryWidthRatio?: number;
}

export type GalleryItem =
  | {
      type: 'image';
      id: string;
      src: string;
      width: number;
      height: number;
      alt: string;
      title?: string;
      showTitle?: boolean;
      visibility?: 'public' | 'team' | 'private';
      cardWidth?: number;
      cardHeight?: number;
      cardPaddingBottom?: number;
      lockedAspectRatio?: boolean;
    }
  | {
      type: 'text';
      id: string;
      content: string;
      title?: string;
      showTitle?: boolean;
      style?: MemoStyle;
      visibility?: 'public' | 'team' | 'private';
      cardWidth?: number;
      cardHeight?: number;
      cardPaddingBottom?: number;
      lockedAspectRatio?: boolean;
    }
  | {
      type: 'video';
      id: string;
      src: string; // Thumbnail URL
      videoId: string;
      width?: number;
      height?: number;
      alt?: string;
      title?: string;
      showTitle?: boolean;
      visibility?: 'public' | 'team' | 'private';
      cardWidth?: number;
      cardHeight?: number;
      cardPaddingBottom?: number;
      lockedAspectRatio?: boolean;
  };

export interface MemoStyle {
  fontFamily?: string;
  fontSize?: string;
  backgroundColor?: string;
  color?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
}

export interface ContentBlock {
  id: string;
  type: 'text' | 'image' | 'video';
  content: string;
  width?: number;
  order?: number;
}

export type BackgroundBox = { x:number; y:number; w:number; h:number };

export interface Project {
  background?: BackgroundBox | null;
  id: string;
  title: string;
  slug: string;
  imageUrl: string;
  link: string;
  showId?: boolean;
  showTitle?: boolean;
  hasDetailLink?: boolean;
  type?: 'project' | 'video' | 'memo';
  videoId?: string;
  content?: string;
  memoStyle?: MemoStyle;
  linkedPage?: 'news' | 'essays' | null;  // 메모 카드 링크 대상 페이지
  linkedItemId?: string;  // 링크된 뉴스/에세이 아이템 ID
  details?: ProjectDetail;
  descriptionBlocks?: ContentBlock[];
  galleryImages?: GalleryItem[];
  isVisible?: 'public' | 'team' | 'private' | boolean; // Allow boolean for backward compatibility but prefer string
  cardWidth?: number;  // Image display width
  cardHeight?: number; // Image display height
  cardPaddingBottom?: number; // Extra padding below image
  lockedAspectRatio?: boolean;
  galleryWidthRatio?: number; // Added to store gallery width ratio (0-100)
}

export const projects: Project[] = [
  {
    id: "320",
    title: "ADIDAS Arena",
    slug: "adidas-arena",
    imageUrl: "https://placehold.co/600x400?text=ADIDAS+Arena",
    link: "/projet/adidas-arena",
  },
  {
    id: "257",
    title: "IMVT",
    slug: "257-imvt",
    imageUrl: "https://placehold.co/600x800?text=IMVT",
    link: "/projet/257-imvt",
    details: {
      year: "2017",
      location: "Marseille",
      client: "OPPIC",
      mandataire: "NP2F",
      partners: "Marion Bernard, Point Supreme, Jacques Lucan",
      team: "Atelier Roberta, DVVD, Alto ingénierie, VPEAS, Peutz, 8-18",
      program: "Construction de l'Institut Méditerranéen de la Ville et des Territoires",
      area: "12 500 m² (+ 8 500 m² d'espaces extérieurs)",
      cost: "26 000 000",
      mission: "Complète",
      status: "livré en 2023",
      photographer: "@Maxime Delvaux, @Antoine Espinasseau",
    },
    galleryImages: Array.from({ length: 34 }, (_, i) => {
      // Simulate different aspect ratios
      const width = 1200;
      const height = i % 3 === 0 ? 1600 : i % 2 === 0 ? 800 : 1200; // Portrait, Landscape, Square mix
      return {
        type: 'image',
        id: `imvt-img-${i}`,
        src: `https://placehold.co/${width}x${height}?text=IMVT+${i + 1}`,
        width,
        height,
        alt: `IMVT View ${i + 1}`,
      };
    }),
  },
  {
    id: "223",
    title: "Cathédrale des sports",
    slug: "cathedrale-des-sports-2",
    imageUrl: "https://placehold.co/600x400?text=Cathedrale",
    link: "/projet/cathedrale-des-sports-2",
  },
  {
    id: "409",
    title: "FIRA Barcelona",
    slug: "fira-barcelona",
    imageUrl: "https://placehold.co/800x600?text=FIRA",
    link: "/projet/fira-barcelona",
  },
  {
    id: "388",
    title: "Centre sportif Victoria",
    slug: "centre-sportif-victoria",
    imageUrl: "https://placehold.co/600x400?text=Victoria",
    link: "/projet/centre-sportif-victoria",
  },
  {
    id: "404",
    title: "Complexe sportif",
    slug: "complexe-sportif",
    imageUrl: "https://placehold.co/600x400?text=Complexe",
    link: "/projet/complexe-sportif",
  },
  {
    id: "402",
    title: "Logements / Parking",
    slug: "logements-zac-littorale",
    imageUrl: "https://placehold.co/600x500?text=Logements",
    link: "/projet/logements-zac-littorale",
  },
  {
    id: "398",
    title: "Groupe scolaire",
    slug: "groupe-scolaire",
    imageUrl: "https://placehold.co/600x400?text=Ecole",
    link: "/projet/groupe-scolaire",
  },
  {
    id: "393",
    title: "Stade Union Saint-Gilloise",
    slug: "stade-union-saint-gilloise",
    imageUrl: "https://placehold.co/600x400?text=Stade",
    link: "/projet/stade-union-saint-gilloise",
  },
  {
    id: "390",
    title: "Hôpital Gustave Roussy",
    slug: "nouveau-centre-de-recherche-hopital-gustave-roussy",
    imageUrl: "https://placehold.co/600x400?text=Hopital",
    link: "/projet/nouveau-centre-de-recherche-hopital-gustave-roussy",
  },
  {
    id: "367",
    title: "Centre de Basket / Bureaux",
    slug: "centre-de-basket-bureaux",
    imageUrl: "https://placehold.co/600x400?text=Basket",
    link: "/projet/centre-de-basket-bureaux",
  },
  {
    id: "352",
    title: "Salle d’armes et dojo",
    slug: "centre-sportif-blr",
    imageUrl: "https://placehold.co/600x400?text=Dojo",
    link: "/projet/centre-sportif-blr",
  },
];
