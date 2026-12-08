import {Composition} from 'remotion';
import {RakaVsLeonScene} from './scenes/RakaVsLeonScene';
import {RunTestScene} from './scenes/RunTestScene';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="RakaVsLeon"
        component={RakaVsLeonScene}
        durationInFrames={300}
        fps={60}
        width={1920}
        height={1080}
        defaultProps={{
          rakaColor: '#050507',
          leonColor: '#0f172a',
          leonAuraColor: '#38bdf8',
          magicCircleColor: '#38bdf8',
          backgroundColor: '#e8eef5',
        }}
      />
      <Composition
        id="RunTest"
        component={RunTestScene}
        durationInFrames={144}
        fps={60}
        width={1920}
        height={1080}
        defaultProps={{
          rakaColor: '#050507',
          backgroundColor: '#e8eef5',
          zoom: 2.2,
        }}
      />
    </>
  );
};
