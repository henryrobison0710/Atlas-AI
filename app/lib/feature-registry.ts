
export type FeatureCategory =
  | "Academic"
  | "Productivity"
  | "AI Tools"
  | "Personal"
  | "Career";

export type AtlasFeature = {
  id: string;
  name: string;
  description: string;
  category: FeatureCategory;
  href: string;
  icon: string;
  defaultEnabled: boolean;
};

export const atlasFeatures: AtlasFeature[] = [
  {
    id: "assignments",
    name: "Assignments",
    description: "Organize coursework, deadlines, and academic responsibilities.",
    category: "Academic",
    href: "/assignments",
    icon: "book-open",
    defaultEnabled: true,
  },
  {
    id: "tasks",
    name: "Tasks",
    description: "Manage daily tasks, priorities, and personal goals.",
    category: "Productivity",
    href: "/tasks",
    icon: "check-square",
    defaultEnabled: true,
  },
  {
    id: "website-analyzer",
    name: "Website Analyzer",
    description: "Research websites and explore information with AI assistance.",
    category: "AI Tools",
    href: "/website-analyzer",
    icon: "globe",
    defaultEnabled: true,
  },
  {
    id: "files",
    name: "Files",
    description: "Access and organize your important documents.",
    category: "Productivity",
    href: "/files",
    icon: "folder",
    defaultEnabled: true,
  },
  {
    id: "settings",
    name: "Settings",
    description: "Manage your Atlas workspace and preferences.",
    category: "Personal",
    href: "/settings",
    icon: "settings",
    defaultEnabled: true,
  },
  {
    id: "gpa-calculator",
    name: "GPA Calculator",
    description: "Calculate your GPA and explore potential grade outcomes.",
    category: "Academic",
    href: "/academic",
    icon: "graduation-cap",
    defaultEnabled: false,
  },
  {
    id: "ai-research",
    name: "AI Research Assistant",
    description: "Explore topics, gather information, and organize research.",
    category: "AI Tools",
    href: "/research",
    icon: "brain",
    defaultEnabled: false,
  },
  {
    id: "career-center",
    name: "Career Center",
    description: "Organize career goals, resumes, internships, and applications.",
    category: "Career",
    href: "/career",
    icon: "briefcase",
    defaultEnabled: false,
  },
];
