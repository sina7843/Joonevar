'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { ImageFocus } from '../media/focus.ts';
import { Icon } from './icon.tsx';
import { IconButton } from './icon-button.tsx';
import { RecordImageFrame } from './record-image-frame.tsx';

export interface Story {
  readonly href: string;
  readonly titleFa: string;
  readonly summaryFa: string;
  readonly kindFa: string;
  readonly readMinutes: number;
  readonly imageFileId: string | null;
  readonly imageAltFa: string | null;
  readonly imageFocus?: ImageFocus | null;
  readonly testId?: string;
}

const fa = (n: number) => n.toLocaleString('fa-IR');

/**
 * DS *StoryHero* (`.hz-story`, CMPA2-021): up to four stories turned by hand,
 * never on a timer. Every story is in the page, so nothing depends on the
 * script to be found; one story shows no controls.
 */
export function StoryHero({ stories, label }: { stories: readonly Story[]; label: string }) {
  const [at, setAt] = useState(0);
  const go = (to: number) => setAt((to + stories.length) % stories.length);
  return (
    <section className="hz-story" aria-roledescription="carousel" aria-label={label} data-testid="story-hero">
      {stories.map((story, index) => (
        <div key={story.href} className="contents" hidden={index !== at} style={index === at ? undefined : { display: 'none' }}>
          <RecordImageFrame variant="banner" fileId={story.imageFileId} altFa={story.imageAltFa} focus={story.imageFocus} priority={index === 0} />
          <div className="hz-story__body" role="group" aria-roledescription="slide" aria-label={fa(index + 1) + ' از ' + fa(stories.length)}>
            <span className="hz-tag">{story.kindFa}</span>
            <h2 className="hz-story__title">
              <Link href={story.href} data-testid={story.testId}>
                {story.titleFa}
              </Link>
            </h2>
            <p className="hz-story__summary">{story.summaryFa}</p>
            <div className="hz-story__foot">
              <div className="hz-meta">
                <span className="hz-meta__item">
                  <Icon name="clock" size="xs" />
                  {fa(story.readMinutes) + ' دقیقه مطالعه'}
                </span>
              </div>
              {stories.length > 1 ? (
                <div className="hz-carousel">
                  <IconButton icon="caretLeft" mirror className="hz-icon-btn--outline" label="داستان قبلی" onClick={() => go(at - 1)} />
                  <div className="hz-carousel-dots">
                    {stories.map((dot, n) => (
                      <button key={dot.href} type="button" aria-label={'داستان ' + fa(n + 1) + ': ' + dot.titleFa} aria-current={n === at ? 'true' : undefined} onClick={() => setAt(n)} />
                    ))}
                  </div>
                  <IconButton icon="caretRight" mirror className="hz-icon-btn--outline" label="داستان بعدی" onClick={() => go(at + 1)} />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}
