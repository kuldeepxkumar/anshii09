import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import '../css/story.css';
import { OurStoryModal } from './modules/OurStoryModal';

function UniverseHost() {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [storyOpen, setStoryOpen] = useState(false);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (
        event.source === iframeRef.current?.contentWindow &&
        event.data?.type === 'open-our-story'
      ) {
        setStoryOpen(true);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <div className="universe-host">
      <iframe
        title="Our Little Universe"
        ref={iframeRef}
        src="./universe.html"
        className="universe-frame"
        allow="autoplay; fullscreen"
      />
      {storyOpen && <OurStoryModal onClose={() => setStoryOpen(false)} />}
    </div>
  );
}

const rootRoute = createRootRoute();

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: (search: Record<string, unknown>) => ({
    story: search.story === true,
    book: typeof search.book === 'string' ? search.book : 'letter',
    page: Number(search.page) || 0,
    batch: Number(search.batch) || 0,
    q: typeof search.q === 'string' ? search.q : '',
    date: typeof search.date === 'string' ? search.date : '',
  }),
  component: UniverseHost,
});

const router = createRouter({
  routeTree: rootRoute.addChildren([indexRoute]),
  history: createMemoryHistory({ initialEntries: ['/'] }),
});

const queryClient = new QueryClient();

createRoot(document.getElementById('app')!).render(
  <QueryClientProvider client={queryClient}>
    <RouterProvider router={router} />
  </QueryClientProvider>,
);
