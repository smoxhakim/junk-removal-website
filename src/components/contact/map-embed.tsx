'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

type MapAddress = { street: string; locality: string };

type MapViewProps = {
  address: MapAddress;
  embedSrc: string;
  loaded: boolean;
  onShow: () => void;
  iframeRef?: React.Ref<HTMLIFrameElement>;
};

/**
 * The map box: a static panel with the address and a "Show map" button, or,
 * once loaded, the Google Maps embed. Both fill the same 4:3 (16:9 from 640px)
 * box, so showing the map moves nothing. Presentational: MapEmbed holds the state.
 */
export function MapView({ address, embedSrc, loaded, onShow, iframeRef }: MapViewProps) {
  return (
    <div className="aspect-[4/3] overflow-hidden rounded-lg border border-hairline bg-surface-2 sm:aspect-[16/9]">
      {loaded ? (
        <iframe
          ref={iframeRef}
          title={`Map showing ${address.street}, ${address.locality}`}
          src={embedSrc}
          className="size-full border-0"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <div className="flex size-full flex-col items-start justify-center gap-sm p-lg">
          <p className="[overflow-wrap:anywhere]">
            {address.street}
            <br />
            <span className="tabular-nums">{address.locality}</span>
          </p>
          <Button onClick={onShow}>Show map</Button>
          <p className="text-text-muted">Showing the map loads it from Google Maps.</p>
        </div>
      )}
    </div>
  );
}

/**
 * The only client JavaScript on the contact page. The page makes no third-party
 * request while it loads: the Google Maps iframe is added to the document only
 * when the visitor clicks "Show map", and focus moves to it so keyboard users
 * are not left on a button that has just disappeared.
 */
export function MapEmbed({ address, embedSrc }: { address: MapAddress; embedSrc: string }) {
  const [loaded, setLoaded] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (loaded) iframeRef.current?.focus();
  }, [loaded]);

  return <MapView address={address} embedSrc={embedSrc} loaded={loaded} onShow={() => setLoaded(true)} iframeRef={iframeRef} />;
}
