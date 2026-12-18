import { createHash, timingSafeEqual } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { get } from '@vercel/blob'

export const runtime = 'nodejs'

function normalize(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US')
}

function matchesExpected(value: string, expected: string) {
  const receivedHash = createHash('sha256').update(normalize(value)).digest()
  const expectedHash = createHash('sha256').update(normalize(expected)).digest()
  return timingSafeEqual(receivedHash, expectedHash)
}

function jsonError(message: string, status: number) {
  return Response.json(
    { error: message },
    {
      status,
      headers: { 'Cache-Control': 'private, no-store, max-age=0' },
    },
  )
}

export async function POST(request: Request) {
  const expectedPrn = process.env.STUDENT_RESULT_PRN
  const expectedMotherName = process.env.STUDENT_RESULT_MOTHER_NAME

  if (!expectedPrn || !expectedMotherName) {
    return jsonError('Result lookup is not configured. Please contact the administrator.', 503)
  }

  let details: unknown
  try {
    details = await request.json()
  } catch {
    return jsonError('Enter your PRN and mother’s name.', 400)
  }

  if (!details || typeof details !== 'object') {
    return jsonError('Enter your PRN and mother’s name.', 400)
  }

  const { prn, motherName } = details as Record<string, unknown>
  if (
    typeof prn !== 'string' ||
    typeof motherName !== 'string' ||
    prn.length > 32 ||
    motherName.length > 120 ||
    !prn.trim() ||
    !motherName.trim()
  ) {
    return jsonError('Enter your PRN and mother’s name.', 400)
  }

  if (!matchesExpected(prn, expectedPrn) || !matchesExpected(motherName, expectedMotherName)) {
    return jsonError('Result lookup is not configured. Please contact the administrator.', 401)
  }

  try {
    const blob = await get('sem3-result.pdf', { access: 'private', useCache: false })
    if (blob?.statusCode === 200 && blob.stream) {
      return new Response(blob.stream, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'inline; filename="NMIET-Sem-3-Result.pdf"',
          'Cache-Control': 'private, no-store, max-age=0',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    }

    const pdfPath = path.join(process.cwd(), 'private-results', 'sem3-result.pdf')
    const pdf = await readFile(pdfPath)
    return new Response(pdf, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline; filename="NMIET-Sem-3-Result.pdf"',
        'Cache-Control': 'private, no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return jsonError('The result PDF is temporarily unavailable.', 503)
  }
}
