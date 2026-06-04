import { useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'year' }
  | { name: 'people' }
  | { name: 'person'; id: string }
  | { name: 'account' }
  | { name: 'settings' };

function parse(hash: string): Route {
  const h = hash.replace(/^#\/?/, '');
  const [seg, id] = h.split('/');
  switch (seg) {
    case 'year': return { name: 'year' };
    case 'people': return { name: 'people' };
    case 'person': return id ? { name: 'person', id } : { name: 'people' };
    case 'account': return { name: 'account' };
    case 'settings': return { name: 'settings' };
    default: return { name: 'home' };
  }
}

export function routeToHash(r: Route): string {
  switch (r.name) {
    case 'home': return '#/';
    case 'year': return '#/year';
    case 'people': return '#/people';
    case 'person': return `#/person/${r.id}`;
    case 'account': return '#/account';
    case 'settings': return '#/settings';
  }
}

export function navigate(r: Route) {
  window.location.hash = routeToHash(r);
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash));
  useEffect(() => {
    const onHash = () => setRoute(parse(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return route;
}
