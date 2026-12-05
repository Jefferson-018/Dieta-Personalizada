import React, { useState } from 'react';

// Imagem com fallback: se a foto não carregar (rede instável, URL fora
// do ar), ela some e o card continua legível sobre o fundo escuro,
// sem quebrar o layout nem mostrar ícone de imagem quebrada.
interface SafeImgProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
}

export const SafeImg: React.FC<SafeImgProps> = ({ src, alt, className, ...rest }) => {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
      {...rest}
    />
  );
};
