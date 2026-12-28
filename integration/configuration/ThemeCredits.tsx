const testReferences = [
  ['Faceted cards', 'Smit-Prajapati/dull-dolphin-40'],
  ['Wound controls', 'hoshikawamaki/pretty-panther-5'],
  ['Soft pill buttons', 'FColombati/spotty-snake-82'],
  ['Power rocker', 'Nawsome/empty-snail-69'],
  ['Seven-square chase', 'ZacharyCrespin/grumpy-stingray-26'],
  ['Walking kiwi', 'AatreyuShau/lazy-quail-10'],
  ['Datasheet sections', 'joe-watson-sbf/rude-shrimp-21'],
  ['Aurora', 'Ashon-G/mean-mayfly-77'],
  ['Blinking face', 'preet_7613/new-cougar-63'],
  ['Rolling ball', 'dovatgabriel/massive-vampirebat-17'],
  ['Isometric cubes', 'csemszepp/tiny-firefox-14'],
  ['Glowing checkboxes', '00Kubi/hot-dragonfly-56'],
  ['Signal switch', 'csemszepp/witty-fly-56'],
  ['Lifted miniatures', 'MuhammadHasann/friendly-dragonfly-11'],
  ['Pearl switch', 'mobinkakei/great-skunk-8'],
  ['Dimpled switch', 'njesenberger/rude-stingray-22'],
  ['Quantity buttons', 'FColombati/fast-puma-20'],
  ['Radio selectors', 'AmIt-DasIT/neat-turkey-32'],
  ['Inset fields', 'coslac/silly-grasshopper-20'],
  ['Nested prism', 'andrew-manzyk/young-walrus-64'],
  ['Sprouting leaves', 'MuhammadHasann/great-fish-88'],
  ['Stacking boxes', 'Admin12121/black-sheep-17'],
  ['Shadow depth', 'Stavros2410/wet-duck-69'],
  ['Accent swatches', 'Cobp/horrible-quail-18'],
  ['Traced portrait', 'SelfMadeSystem/giant-bird-69'],
  ['Day and night', 'mamyapro123/cuddly-warthog-66'],
  ['Sliding squares', 'Nawsome/slimy-tiger-93'],
  ['Glass selectors', 'LilaRest/soft-baboon-75'],
  ['Floating labels', 'AmIt-DasIT/weak-donkey-85'],
  ['Colour filters', 'ayman-ashine/wicked-liger-39']
];

export function ThemeCredits() {
  return (
    <details
      data-ork-original=""
      data-puppy-original=""
      className="surface-card p-3 text-sm text-body"
    >
      <summary className="cursor-pointer font-semibold text-foreground focus-ring-primary">
        Credits and licences
      </summary>
      <div className="mt-3 grid gap-3 leading-relaxed [&_a]:underline [&_a]:underline-offset-2">
        <OrkCredits />
        <section>
          <h3 className="font-semibold text-foreground">Rust &amp; ruin surfaces</h3>
          <p>
            Rust Coarse 01 uses photography by Dimitrios Savva and processing by Rico Cilliers.
            Metal Plate 02 and Green Metal Rust are by Rob Tuytel. Rusty Metal 03 is by Amal Kumar.
            These Poly Haven assets are released under CC0.
          </p>
          <p className="flex flex-wrap gap-x-3 gap-y-1">
            <a href="https://polyhaven.com/a/rust_coarse_01" target="_blank" rel="noreferrer">
              Rust Coarse 01
            </a>
            <a href="https://polyhaven.com/a/metal_plate_02" target="_blank" rel="noreferrer">
              Metal Plate 02
            </a>
            <a href="https://polyhaven.com/a/green_metal_rust" target="_blank" rel="noreferrer">
              Green Metal Rust
            </a>
            <a href="https://polyhaven.com/a/rusty_metal_03" target="_blank" rel="noreferrer">
              Rusty Metal 03
            </a>
            <a href="https://polyhaven.com/license" target="_blank" rel="noreferrer">
              Poly Haven licence
            </a>
          </p>
        </section>
        <section>
          <h3 className="font-semibold text-foreground">Depot Ork photography</h3>
          <p>
            The Battlewagon image comes from Depot&apos;s existing private unit-art library. Its
            recorded source is Adeptus Ars.
          </p>
          <a
            href="https://www.adeptusars.com/wp-content/uploads/2023/07/Battlewagon.jpg"
            target="_blank"
            rel="noreferrer"
          >
            Battlewagon source
          </a>
        </section>
        <section>
          <h3 className="font-semibold text-foreground">Bundled type</h3>
          <p>
            Bangers by The Bangers Project Authors powers the comic Ork display. Black Ops One by
            The Black-Ops Project Authors powers Rust &amp; ruin. The Puppy Nunito build is a
            modified Nunito by The Nunito Project Authors. Cinzel is by The Cinzel Project Authors
            and Chivo Mono is by The Chivo Project Authors. Each bundled font includes its local SIL
            Open Font License file.
          </p>
          <p className="flex flex-wrap gap-x-3 gap-y-1">
            <a
              href={new URL('./ork-font/OFL.txt', import.meta.url).href}
              target="_blank"
              rel="noreferrer"
            >
              Bangers licence
            </a>
            <a
              href={new URL('./ork-iron/OFL.txt', import.meta.url).href}
              target="_blank"
              rel="noreferrer"
            >
              Black Ops One licence
            </a>
            <a
              href={new URL('./puppy-font/OFL.txt', import.meta.url).href}
              target="_blank"
              rel="noreferrer"
            >
              Puppy Nunito licence
            </a>
            <a
              href={new URL('./fonts/cinzel-LICENSE.txt', import.meta.url).href}
              target="_blank"
              rel="noreferrer"
            >
              Cinzel licence
            </a>
            <a
              href={new URL('./fonts/chivo-mono-LICENSE.txt', import.meta.url).href}
              target="_blank"
              rel="noreferrer"
            >
              Chivo Mono licence
            </a>
          </p>
        </section>
        <details>
          <summary className="cursor-pointer font-semibold text-foreground">
            Test theme inspirations
          </summary>
          <p>
            Original Depot adaptations of{' '}
            <a href="https://github.com/adamgiebl/neumorphism" target="_blank" rel="noreferrer">
              Adam Giebl’s Neumorphism
            </a>{' '}
            and these Uiverse designs.
          </p>
          <ul className="grid gap-1 sm:grid-cols-2">
            {testReferences.map(([label, path]) => (
              <li key={path}>
                <a href={'https://uiverse.io/' + path} target="_blank" rel="noreferrer">
                  {label} · {path.split('/')[0]}
                </a>
              </li>
            ))}
          </ul>
        </details>
        <p className="text-muted">
          Original theme sounds and the PuppyNet jingle were made with Sound.
        </p>
      </div>
    </details>
  );
}

function OrkCredits() {
  const references = [
    ['Comic radios', 'chase2k25/tasty-newt-31'],
    ['Radio selectors', 'chase2k25/odd-elephant-16'],
    ['Arcade button', 'chase2k25/quick-goose-58'],
    ['Claw switch', 'chase2k25/plastic-kangaroo-51'],
    ['Analog sound meter', 'chase2k25/thin-earwig-61'],
    ['Mechanical control panel', 'chase2k25/tasty-badger-31'],
    ['Chain drive', 'chase2k25/mean-crab-71'],
    ['Doodle form', 'mamyapro123/curvy-bear-51'],
    ['Comic form', 'craig_8499/tricky-goose-60'],
    ['Day and night', 'mamyapro123/cuddly-warthog-66'],
    ['Power button', 'mamyapro123/great-insect-26'],
    ['Sketched upload', 'mamyapro123/quick-seahorse-83']
  ];
  return (
    <details>
      <summary className="cursor-pointer font-semibold text-foreground">
        WAAAGH! control inspirations
      </summary>
      <p>These designs from Uiverse and Collect UI inspired the Ork controls.</p>
      <ul className="grid gap-1 sm:grid-cols-2">
        {references.map(([label, path]) => (
          <li key={path}>
            <a href={'https://uiverse.io/' + path} target="_blank" rel="noreferrer">
              {label} · {path.split('/')[0]}
            </a>
          </li>
        ))}
        <li>
          <a
            href="https://collectui.com/designs/button-ui-design-inspiration/8e80d6d2-862a-41ea-90d5-3894cf912dcd"
            target="_blank"
            rel="noreferrer"
          >
            Krump combo button · Cuvii
          </a>
        </li>
      </ul>
    </details>
  );
}
