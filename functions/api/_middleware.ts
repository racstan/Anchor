// Any other /api/* address is a JSON 404 rather than the app's HTML.
export const onRequest = async ({ request, next }: { request: Request; next: () => Promise<Response> }): Promise<Response> => {
  const { pathname } = new URL(request.url)
  if (pathname === '/api/anchor-ai' || pathname === '/api/license') return next()
  return new Response(JSON.stringify({ error: 'Not found.' }), { status: 404, headers: { 'content-type': 'application/json' } })
}
