
export async function sha256File(file) {
  if (!file) {
    throw new Error('Please select a file.')
  }

  const buffer = await file.arrayBuffer()

  const hashBuffer = await crypto.subtle.digest(
    'SHA-256',
    buffer
  )

  const hashArray = Array.from(new Uint8Array(hashBuffer))

  return hashArray
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')
}
