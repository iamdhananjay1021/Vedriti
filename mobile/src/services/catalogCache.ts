import { File, Paths } from 'expo-file-system';

const file = () => new File(Paths.document, 'catalog.json');

export const catalogCache = {
  read<T>(): Partial<T> {
    try {
      const saved = file();
      return saved.exists ? JSON.parse(saved.textSync()) : {};
    } catch {
      return {};
    }
  },
  write(value: unknown): void {
    try {
      const target = file();
      if (!target.exists) target.create();
      target.write(JSON.stringify(value));
    } catch {}
  },
};
