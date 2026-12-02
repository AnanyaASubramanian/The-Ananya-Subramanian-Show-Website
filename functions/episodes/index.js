// /episodes on its own has no page: send visitors to the guests list.
export function onRequest({ request }) {
  return Response.redirect(new URL('/guests', request.url).toString(), 301);
}
