declare module 'expo-file-system/legacy' {
  export const documentDirectory: string | null;
  export function makeDirectoryAsync(dir: string, options?: { intermediates?: boolean }): Promise<void>;
  export function copyAsync(options: { from: string; to: string }): Promise<void>;
  const _default: {
    documentDirectory: string | null;
    makeDirectoryAsync: typeof makeDirectoryAsync;
    copyAsync: typeof copyAsync;
  };
  export default _default;
}
