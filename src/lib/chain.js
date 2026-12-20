
import { sha256Text } from './hash'

function compareEntryIds(left, right) {
  const leftId = left?.id
  const rightId = right?.id
  const isInteger = value =>
    (typeof value === 'number' && Number.isSafeInteger(value)) ||
    (typeof value === 'string' && /^-?\d+$/.test(value))

  if (isInteger(leftId) && isInteger(rightId)) {
    const leftNumber = BigInt(leftId)
    const rightNumber = BigInt(rightId)
    return leftNumber < rightNumber ? -1 : leftNumber > rightNumber ? 1 : 0
  }

  const leftText = String(leftId ?? '')
  const rightText = String(rightId ?? '')
  return leftText < rightText ? -1 : leftText > rightText ? 1 : 0
}

export async function verifyChain(rows) {
  if (!Array.isArray(rows)) {
    return {
      ok: false,
      reason: 'Invalid audit log data.'
    }
  }

  const sortedRows = [...rows].sort(compareEntryIds)
  let previousHash = 'GENESIS'

  for (let i = 0; i < sortedRows.length; i++) {
    const row = sortedRows[i]
    const entryNo = i + 1

    if (!row || typeof row !== 'object') {
      return {
        ok: false,
        entryNo,
        reason: 'Invalid audit entry.'
      }
    }

    if (row.id === null || row.id === undefined) {
      return {
        ok: false,
        entryNo,
        reason: 'Audit entry is missing its ID.'
      }
    }

    if (row.prev_hash !== previousHash) {
      return {
        ok: false,
        entryNo,
        id: row.id,
        reason: 'Previous hash does not match the preceding entry.'
      }
    }

    if (typeof row.payload !== 'string' || row.payload.length === 0) {
      return {
        ok: false,
        entryNo,
        id: row.id,
        reason: 'Missing or invalid audit payload.'
      }
    }

    if (typeof row.entry_hash !== 'string' || row.entry_hash.length === 0) {
      return {
        ok: false,
        entryNo,
        id: row.id,
        reason: 'Missing entry hash.'
      }
    }

    const calculatedHash = await sha256Text(
      `${row.prev_hash}|${row.payload}`
    )

    if (calculatedHash !== row.entry_hash) {
      return {
        ok: false,
        entryNo,
        id: row.id,
        reason: 'Calculated hash does not match the stored entry hash.'
      }
    }

    let payload
    try {
      payload = JSON.parse(row.payload)
    } catch {
      return {
        ok: false,
        entryNo,
        id: row.id,
        reason: 'Audit payload is not valid JSON.'
      }
    }

    if (
      !payload ||
      typeof payload !== 'object' ||
      Array.isArray(payload) ||
      typeof row.action !== 'string' ||
      row.evidence_id === null ||
      row.evidence_id === undefined ||
      payload.action !== row.action ||
      payload.evidence_id === null ||
      payload.evidence_id === undefined ||
      String(payload.evidence_id) !== String(row.evidence_id)
    ) {
      return {
        ok: false,
        entryNo,
        id: row.id,
        reason: 'Payload action or evidence ID does not match the database record.'
      }
    }

    previousHash = row.entry_hash
  }

  return {
    ok: true,
    totalEntries: sortedRows.length
  }
}
