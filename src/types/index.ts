export type SectionId = 'inicio' | 'sobre-mi' | 'sobre' | 'proyectos' | 'contacto';

export interface SkillTag {
  name: string;
  category: 'frontend' | 'backend' | 'herramientas' | 'otro';
}

export interface SkillGroup {
  category: string;
  skills: SkillTag[];
}

export interface Screenshot {
  url: string;
  alt: string;
  caption: string;
  kind: 'desktop' | 'phone';
}

export interface Project {
  id: string;
  name: string;
  description: string;
  technologies: string[];
  url: string;
  repoUrl: string;
  imageUrl: string;
  imageAlt: string;
  /** Detalle desplegable. Falta en borradores guardados por una versión anterior. */
  problem?: string;
  decisions?: string[];
  screenshots?: Screenshot[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectInput {
  name: string;
  description: string;
  technologies: string[];
  url: string;
  repoUrl: string;
  imageUrl: string;
  imageAlt: string;
  problem: string;
  decisions: string[];
  screenshots: Screenshot[];
}

export interface Message {
  id: string;
  name: string;
  email: string;
  message: string;
  status: 'unread' | 'read';
  createdAt: string;
  /** Fecha de borrado lógico (papelera); null si está activo. */
  deletedAt: string | null;
}

export interface ContactLink {
  platform: 'linkedin' | 'github' | 'email' | 'website';
  href: string;
  label: string;
}

export interface ContactFormData {
  name: string;
  email: string;
  message: string;
}

export interface FieldError {
  field: keyof ContactFormData;
  message: string;
}
