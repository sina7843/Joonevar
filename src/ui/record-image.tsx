import type { ComponentProps } from 'react';
import { focusOf } from '../media/focus-reader.ts';
import { RecordImageFrame } from './record-image-frame.tsx';

/** DS *RecordImage* on the server: the frame, cropped around the focal point stored with the picture (CMPA2-032). */
export async function RecordImage(props: Omit<ComponentProps<typeof RecordImageFrame>, 'focus'>) {
  return <RecordImageFrame {...props} focus={await focusOf(props.fileId)} />;
}
