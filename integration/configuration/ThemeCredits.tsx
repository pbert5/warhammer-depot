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
        <p className="text-muted">
          Original theme sounds and the PuppyNet jingle were made with Sound.
        </p>
      </div>
    </details>
  );
}
