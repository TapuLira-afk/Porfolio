export type Tecnologia = {
  nombre: string;
  svgPath: string;
  hex: string;
};

export type ProjectJson = {
  name: string;
  description: string | null;
  lenguajes: string[];
  enlaceDemo: string;
  enlacePage: string;
  desplegado?: boolean;
  imgUserUrl: string;
  nameUserUrl: string;
  tecnologias?: Tecnologia[];
  caseStudy?: string | null;
};

export type Project = ProjectJson & {
  slug: string;
  level: number;
  prettyName: string;
};
