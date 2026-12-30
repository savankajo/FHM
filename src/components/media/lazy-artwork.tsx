import Image from 'next/image';

// Keep the original cover crop and let the browser schedule offscreen artwork.
export default function LazyArtwork({ src, behindOverlay = false }: { src: string; behindOverlay?: boolean }) {
    return <Image src={src} alt="" fill unoptimized loading="lazy" decoding="async"
        style={{ objectFit: 'cover', borderRadius: 'inherit', zIndex: behindOverlay ? -2 : undefined }} />;
}
