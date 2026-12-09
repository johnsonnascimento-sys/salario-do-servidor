import React from 'react';
import brandMark from '../../assets/brand-mark.webp';
import './home-brand-art.css';

export function HomeBrandArtwork() {
  return (
    <div className="home-brand-art rounded-2xl" aria-hidden="true">
      <div className="home-brand-art__grid" />
      <div className="home-brand-art__rings" />
      <img src={brandMark} alt="" width="544" height="720" fetchPriority="high" />
    </div>
  );
}
