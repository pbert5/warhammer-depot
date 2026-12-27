import { useEffect, useLayoutEffect, useState } from 'react';
import { Pause, Play, Volume2, VolumeX, Wrench, Skull } from 'lucide-react';
import { ToggleSwitch } from '@/components/ui';
import { useConfiguration } from './Provider';
import { orkLevel, orkSound, saveOrkLevel, stopOrkSound, orkAction } from './ork-sound';
import { OrkEffects } from './OrkEffects';
import { OrkPanel, orkOptions } from './OrkPanel';
import { OrkParade } from './OrkParade';
import { decorateThemeText } from './theme-text';
import { orkText } from './ork-text';
import './ork-extreme.css';
import './ork-radio.css';
import './ork-iron.css';

export function OrkSwitch() {
  const { values, personal, profileId, savePersonal, loading } = useConfiguration();
  const [busy, setBusy] = useState(false);
  if (values.visualTheme !== 'WAAAGH!') return null;
  const enabled = personal.values.orkExtreme === 'true';
  const rust = personal.values.orkFinish === 'rust';
  async function change(next: boolean, finish = rust ? 'rust' : 'comic') {
    if (next) orkSound(finish === 'rust' ? 'clank' : 'horn', orkLevel(profileId));
    setBusy(true);
    try {
      await savePersonal({
        ...personal,
        values: { ...personal.values, orkExtreme: String(next), orkFinish: finish }
      });
    } catch {
      /* ConfigurationLink shows the profile error. */
    } finally {
      setBusy(false);
    }
  }
  return (
    <fieldset
      data-ork-original=""
      className="ork-mode surface-card"
      disabled={loading || !profileId || busy}
    >
      <Skull size={28} aria-hidden="true" />
      <div>
        <strong>Extreme WAAAGH!</strong>
        <p className="text-sm">
          {enabled
            ? rust
              ? 'Rust & ruin • Vox channel open.'
              : 'Radio WAAAGH! iz live. Switch off fer regular WAAAGH!'
            : 'Unleash da grotz, flyin’ scrap, red buggies, Ork talk an’ a dangerous amount of dakka.'}
        </p>
      </div>
      <ToggleSwitch
        label=""
        ariaLabel="Extreme WAAAGH!"
        enabled={enabled}
        onChange={(next) => change(next)}
      />
      {enabled && rust && (
        <div className="ork-wagon" aria-hidden="true">
          <div>
            <span>BAD MOONS &nbsp; // &nbsp; ARMOURED KOLUMN</span>
            <b>
              DA IRON
              <br />
              HORDE
            </b>
            <small>NO BRAKES &nbsp; / &nbsp; NO MERCY</small>
          </div>
        </div>
      )}
      {enabled && (
        <div className="ork-finishes" role="group" aria-label="WAAAGH! finish">
          <button type="button" aria-pressed={!rust} onClick={() => change(true, 'comic')}>
            Comic mayhem
          </button>
          <button type="button" aria-pressed={rust} onClick={() => change(true, 'rust')}>
            Rust &amp; ruin
          </button>
        </div>
      )}
    </fieldset>
  );
}

const bulletins = [
  'TRAFFIK REPORT  //  ALL LANES ARE DA FAST LANE',
  'MISSING  //  ONE PURPLE TRUKK. LAST SEEN BEFORE WE PAINTED IT.',
  'DA MEK SEZ  //  IF IT RATTLES, TURN UP DA ENGINE',
  'WEATHER  //  A LIGHT DRIZZLE OF NUTZ AN’ BOLTZ',
  'SPORT  //  SQUIG WINS EATIN’ CONTEST. JUDGES STILL MISSING.',
  'ADVERT  //  BUY ONE CHOPPA, TAKE DA UVVER ONE BY FORCE',
  'BREAKIN’ NEWS  //  GROT FINDS BRAKE PEDAL. GROT SACKED.'
].join('   ✦   ');
const orders = [
  'WAR CHANNEL   //   DA GATES ARE DOWN. SEND IN DA LADZ.',
  'MEK REPORT   //   HOT IRON. BLACK SMOKE. ENGINES READY.',
  'BOSS ORDERS   //   LOOT DA WRECKS. LEAVE NUFFIN’ STANDIN’.',
  'FRONT LINE   //   STOMPAS ON DA RIDGE. BRING UP DA BIG GUNZ.',
  'TRANSMISSION   //   WE IZ DA STORM. WE IZ DA WAAAGH!'
].join('    +++    ');
const shouts = [
  'OI! DAT WUZ LOAD-BEARIN’!',
  'ONE TEEF FER DA BOSS!',
  'DA GROT DID IT!',
  'KRUMP STREAK!',
  'DERE’S A BUTTON UNDER ALL DIS SCRAP?!'
];

export function OrkRadio() {
  const { personal, profileId } = useConfiguration();
  const options = orkOptions(personal.values);
  const rust = personal.values.orkFinish === 'rust';
  const [level, setLevel] = useState(() => orkLevel(profileId));
  const [panel, setPanel] = useState(false);
  const [paused, setPaused] = useState(false);
  const [score, setScore] = useState(0);
  const [shout, setShout] = useState(false);
  useLayoutEffect(() => {
    document.documentElement.dataset.orkExtreme = 'true';
    return () => {
      delete document.documentElement.dataset.orkExtreme;
    };
  }, []);
  useLayoutEffect(() => {
    document.documentElement.dataset.orkFinish = rust ? 'rust' : 'comic';
    return () => {
      delete document.documentElement.dataset.orkFinish;
    };
  }, [rust]);
  useLayoutEffect(() => {
    if (paused) document.documentElement.dataset.orkPaused = 'true';
    return () => {
      delete document.documentElement.dataset.orkPaused;
    };
  }, [paused]);
  useLayoutEffect(() => {
    if (options.orkTalk === 'true') return decorateThemeText(document.body, orkText);
  }, [options.orkTalk]);
  useEffect(() => {
    if (!level) return;
    const cue = (event: MouseEvent) => orkAction(event, level);
    document.addEventListener('click', cue, true);
    return () => document.removeEventListener('click', cue, true);
  }, [level]);
  useEffect(() => stopOrkSound, []);
  useEffect(() => {
    if (!score) return;
    setShout(true);
    const timer = window.setTimeout(() => setShout(false), 1650);
    return () => window.clearTimeout(timer);
  }, [score]);
  function krump() {
    setScore((count) => count + 1);
    orkSound('dakka', level);
  }
  return (
    <div className="ork-hud" data-ork-original="">
      <div className="ork-bar">
        <strong className="ork-brand">
          <span>{rust ? 'VOX ' : 'RADIO '}</span>WAAAGH!
        </strong>
        {rust && (
          <span className="ork-meter" aria-hidden="true">
            {Array.from({ length: 10 }, (_, index) => (
              <i key={index} className={index < level ? 'lit' : ''} />
            ))}
          </span>
        )}
        <div className="ork-news" aria-hidden="true">
          {options.orkNews === 'true' &&
            [0, 1].map((i) => <span key={i}>{rust ? orders : bulletins}　✦　</span>)}
        </div>
        <button
          className="ork-krump"
          type="button"
          aria-label={'Krump da button. ' + score + ' teef'}
          title="Krump da button!"
          onClick={krump}
        >
          <Skull size={17} />
          {String(score).padStart(3, '0')}
        </button>
        <label className="ork-volume" title="Sound intensity · 0 is silent · 10 is MAX DAKKA">
          {level ? <Volume2 size={16} /> : <VolumeX size={16} />}
          <input
            aria-label="Sound intensity"
            type="range"
            min="0"
            max="10"
            step="1"
            value={level}
            aria-valuetext={
              level === 0 ? 'Silent' : level === 10 ? '10 · Max dakka' : String(level)
            }
            onChange={(event) => {
              const next = event.target.valueAsNumber;
              setLevel(next);
              saveOrkLevel(profileId, next);
              orkSound('tap', next);
            }}
          />
          <span>{level}</span>
        </label>
        <button
          type="button"
          aria-label={paused ? 'Resume Ork animations' : 'Pause Ork animations'}
          title={paused ? 'Resume Ork animations' : 'Pause Ork animations'}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play size={17} /> : <Pause size={17} />}
        </button>
        <button
          type="button"
          aria-label="WAAAGH! effects"
          title="WAAAGH! effects"
          aria-haspopup="dialog"
          onClick={() => setPanel(true)}
        >
          <Wrench size={19} />
        </button>
      </div>
      {panel && <OrkPanel close={() => setPanel(false)} />}
      {shout && !rust && (
        <div className="ork-shout" role="status">
          {shouts[(score - 1) % shouts.length]}
        </div>
      )}
      {!rust && (
        <OrkParade
          style={options.orkStyle}
          pet={options.orkCompanion}
          interval={Number(options.orkInterval)}
          corners={options.orkCorners === 'true'}
          paused={paused}
          onRace={() => orkSound('boost', level)}
          onPet={() => {
            orkSound('squig', level);
            setScore((count) => count + 1);
          }}
        />
      )}
      {!paused && (
        <OrkEffects
          rust={rust}
          transitions={options.orkTransitions === 'true'}
          bursts={options.orkBursts === 'true'}
        />
      )}
    </div>
  );
}
