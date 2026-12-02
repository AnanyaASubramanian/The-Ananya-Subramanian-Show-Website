// /episodes on its own has no page: send visitors to the interview library.
export function onRequest({ request }) {
  return Response.redirect(new URL('/interviews', request.url).toString(), 301);
}
