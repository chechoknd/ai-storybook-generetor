export interface Character {
  name: string;
  description: string;
  appearance: string;
  accessories?: string;
  colorPalette?: string;
}

export interface Scene {
  id: number;
  description: string;
  setting?: string;
  characters?: string[];
  action?: string;
}

export interface Story {
  title: string;
  style: string;
  characters: Character[];
  scenes: Scene[];
}
