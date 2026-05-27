export interface KeyboardKey {
  keyCode: string;
  label: string;
  secondaryLabel?: string;
  width: number;
}

export interface KeyboardSection {
  keys: KeyboardKey[];
}

export interface KeyboardRow {
  sections: KeyboardSection[];
  align?: "top" | "middle" | "bottom";
}

export interface FeedItem {
  id: string;
  title: string;
  description: string;
  level: "info" | "error" | "success";
  createdAt: string;
}
