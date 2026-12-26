import { define } from '../core/base.js';
import { FuiFragmentsLadder } from './fragments-ladder.js';

/** The Iris read: the Fragments ladder with the eye, the reticle, the pitch scale and the adjust panel, quiet at rest. */
export class FuiIrisRead extends FuiFragmentsLadder {
  static meta = {
    ...FuiFragmentsLadder.meta,
    tag: 'fui-iris-read',
    category: 'scene',
    job: 'screen',
    summary:
      'The Iris read scene: scroll through records while the mechanical eye blinks and takes in each one. Quiet at rest; reticle and scale appear on scroll or hover.',
    example: '<fui-iris-read records="#projects" filter="tier:secondary" adjust></fui-iris-read>',
    props: {
      ...FuiFragmentsLadder.meta.props,
      object: { ...FuiFragmentsLadder.meta.props.object, default: 'eye' },
      reticle: { ...FuiFragmentsLadder.meta.props.reticle, default: true },
      scale: { ...FuiFragmentsLadder.meta.props.scale, default: true },
      quiet: { ...FuiFragmentsLadder.meta.props.quiet, default: true },
      kicker: { ...FuiFragmentsLadder.meta.props.kicker, default: 'Fragments · iris read' },
    },
  };
}
define(FuiIrisRead);
