import { Container } from '@/components/container';
import { PhotoSlot } from '@/components/photo-slot';
import { Reveal } from '@/components/reveal';
import { COPY_PLACEHOLDER_TEXT, type HomeContent } from '@/lib/home-content';
import { HomeSection } from './home-section';
import { PlaceholderNote } from './placeholder-note';

type CrewProps = Pick<HomeContent, 'crewIntro' | 'crewPhotos'>;

/**
 * DESIGN.md "The crew": text on the left, two 4:5 portraits on the right,
 * stacked on phones. The introduction and the portraits come from the owner;
 * until then each shows a marked placeholder.
 */
export function Crew({ crewIntro, crewPhotos }: CrewProps) {
  return (
    <HomeSection aria-labelledby="crew-heading">
      <Container>
        <Reveal className="grid gap-xl lg:grid-cols-2 lg:items-center">
          <div>
            <h2 id="crew-heading">Who shows up</h2>
            <div className="mt-md max-w-[60ch]">
              {crewIntro ? <p>{crewIntro}</p> : <PlaceholderNote>Crew introduction. {COPY_PLACEHOLDER_TEXT}</PlaceholderNote>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-md">
            {crewPhotos.map((photo, index) =>
              photo ? (
                <PhotoSlot
                  key={index}
                  ratio="4:5"
                  src={photo.src}
                  alt={photo.alt}
                  // Two per row: half the column on phones, a quarter of the content width from 1024px.
                  sizes="(min-width: 1024px) 280px, 50vw"
                />
              ) : (
                <PhotoSlot key={index} ratio="4:5" hint="Crew portrait" />
              ),
            )}
          </div>
        </Reveal>
      </Container>
    </HomeSection>
  );
}
