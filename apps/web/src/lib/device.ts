/** Ce que le site garde sur l'appareil : tout est dans le navigateur (localStorage), sous des clés « spatgg: ». */
const PREFIX = 'spatgg:';
const CHOICE = 'spatgg:choix:';

export type DeviceData = { players: number; pins: number; choices: number };

const keysOf = (storage: Pick<Storage, 'length' | 'key'>) =>
  Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((key): key is string => !!key?.startsWith(PREFIX));

function sizeOf(text: string | null): number {
  try {
    const list: unknown = JSON.parse(text ?? '[]');
    return Array.isArray(list) ? list.length : 0;
  } catch {
    return 0;
  }
}

export const readDevice = (storage: Pick<Storage, 'length' | 'key' | 'getItem'>): DeviceData => ({
  players: sizeOf(storage.getItem(`${PREFIX}players`)),
  pins: sizeOf(storage.getItem(`${PREFIX}pins`)),
  choices: keysOf(storage).filter((key) => key.startsWith(CHOICE)).length,
});

export const clearDevice = (storage: Pick<Storage, 'length' | 'key' | 'removeItem'>) =>
  keysOf(storage).forEach((key) => storage.removeItem(key));
