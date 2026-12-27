export type ListDto = {
  id: string;
  template: string;
  title: string;
  description: string;
  icon: string;
  position: number;
};
export type ListSummary = ListDto & { itemCount: number; doneCount: number };

export type ItemDto = {
  id: string;
  title: string;
  note: string;
  done: boolean;
  position: number;
  data: Record<string, unknown>;
  hasSecret: boolean;
  images: { id: string }[];
  checks: string[];
};
export type ListDetail = { list: ListDto; items: ItemDto[] };
