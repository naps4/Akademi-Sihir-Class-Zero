import {Composition} from 'remotion';
import {Ep01_Part1} from './episodes/ep01/Ep01_Part1';
import {AlanBeckerSandbox} from './scenes/AlanBeckerSandbox';
import {RakaVsLeonScene} from './scenes/RakaVsLeonScene';
import {RunTestScene} from './scenes/RunTestScene';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="AlanBeckerSandbox"
        component={AlanBeckerSandbox}
        durationInFrames={600}
        fps={60}
        width={1080}
        height={1920}
      />
      <Composition
        id="Ep01-Part1-Short"
        component={Ep01_Part1}
        durationInFrames={5400}
        fps={60}
        width={1080}
        height={1920}
      />
      <Composition
        id="Ep01-Part1-Wide"
        component={Ep01_Part1}
        durationInFrames={5400}
        fps={60}
        width={1920}
        height={1080}
      />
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
