import type { ImgHTMLAttributes } from 'react';

type Props = ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; priority?: boolean; unoptimized?: boolean; quality?: number };
export default function Image({ src, fill, priority, unoptimized, quality, style, ...props }: Props) {
    const image = src === '/icon.png' ? `${process.env.NEXT_PUBLIC_RENDERER_BASE}/icon.png` : src;
    return <img {...props} src={image} loading={priority ? 'eager' : props.loading} style={fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%', ...style } : style} />;
}
