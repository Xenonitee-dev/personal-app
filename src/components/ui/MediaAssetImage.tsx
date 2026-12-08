import React, { useEffect, useState } from 'react';
import { getCachedMediaAsset, getMediaAsset, type MediaAssetRecord } from '../../storage/idbStore';

export function useMediaAsset(mediaId: string | null | undefined): MediaAssetRecord | null {
  const [asset, setAsset] = useState<MediaAssetRecord | null>(() => getCachedMediaAsset(mediaId));

  useEffect(() => {
    if (!mediaId) {
      setAsset(null);
      return;
    }
    const cached = getCachedMediaAsset(mediaId);
    if (cached) {
      setAsset(cached);
      return;
    }
    let cancelled = false;
    void getMediaAsset(mediaId).then((loaded) => {
      if (!cancelled) setAsset(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [mediaId]);

  return asset;
}

interface MediaAssetImageProps {
  mediaId: string | null | undefined;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
}

export function MediaAssetImage({
  mediaId,
  alt,
  className = 'w-full h-full object-cover',
  fallback = null,
}: MediaAssetImageProps) {
  const asset = useMediaAsset(mediaId);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [mediaId]);

  if (!asset || errored) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={asset.dataUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}
