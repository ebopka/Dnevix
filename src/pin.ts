// The version fixes the encoding and work factor so future PIN formats can coexist.
export interface PinRecord {
  version: 1
  salt: string
  digest: string
}

const validPin = /^\d{4}$/

async function digestPin(pin: string, salt: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Для работы с PIN-кодом откройте Dnevix через HTTPS или localhost.')
  }

  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      iterations: 600_000,
      salt: Uint8Array.from(atob(salt), char => char.charCodeAt(0)),
    },
    material,
    256,
  )
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}

export async function makePin(pin: string): Promise<PinRecord> {
  if (!validPin.test(pin)) throw new Error('PIN-код должен состоять из четырёх цифр.')
  const salt = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))))
  return { version: 1, salt, digest: await digestPin(pin, salt) }
}

export async function checkPin(pin: string, record: PinRecord): Promise<boolean> {
  if (!validPin.test(pin) || record.version !== 1) return false
  return (await digestPin(pin, record.salt)) === record.digest
}
