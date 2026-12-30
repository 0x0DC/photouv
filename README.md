# PhotoUV

[**Open PhotoUV**](https://0x0dc.github.io/photouv/) · [Download 0.1.0](https://github.com/0x0DC/photouv/releases/tag/v0.1.0) · [Source code](https://github.com/0x0DC/photouv) · [Project page](https://orbitadc.it/progetti/photouv/) · [UV Suite](https://orbitadc.it/progetti/uv-suite/)

**Check what travels with a JPEG before you share it.** PhotoUV is a small, read-only EXIF inspector for the browser. It works in Italian and English. You can compare two photos without uploading either one.

Part of **UV Suite by Orbita DC** alongside TextUV, TabUV, LinkUV and FileUV. Each tool works independently.

![Sample comparison with location hidden](docs/comparison.png)

## Try it with fictional data

1. Open PhotoUV and select **Try two samples**.
2. Compare the two landscapes. The image data is identical. The file on the left has an additional EXIF block with an invented author, two dates, orientation and GPS.
3. Choose **Differences** to see those five findings. Use **Reveal** if you want to check the fictional coordinates. Zero degrees in each direction is a valid result.
4. Choose **Reset** to clear the comparison.

![Synthetic landscape used in PhotoUV](src/samples/paesaggio-senza-exif.jpg)

## Inspect your own files

Use **Choose JPEG** or drop one or two files on the image area. The app checks the JPEG signature in the file itself. You can add a second file through **Compare**. Returning to **Inspect** discards slot B. Choosing the samples replaces both slots.

GPS coordinates stay hidden until you select **Reveal** for that photo. The comparison only checks whether coordinates are present. It never tests whether two locations match. The browser’s visibility event hides revealed coordinates when the document becomes hidden.

| Message | Meaning |
| --- | --- |
| EXIF present | The reader found a supported EXIF structure. Only listed fields are inspected. |
| EXIF not detected | No EXIF signature was found in the JPEG header up to the first scan. |
| Not detected | The field was absent in the inspected data. |
| Not read | The reader could not determine the value. Treat this as inconclusive. |
| Incomplete EXIF | One or more inspected fields could not be decoded. Independent readable fields can still appear. |
| Multiple EXIF blocks | The reader cannot choose a single source. It suppresses the ambiguous values. |

**Review the original before sharing.** Metadata can be wrong or incomplete. A file can contain much more than the displayed fields. PhotoUV does not remove metadata, edit a photo, verify a location, certify a file as safe or detect everything visible in its pixels. See [Privacy and boundaries](PRIVACY.md).

## Build and run

Use Node.js 24 and npm. The application has no runtime package dependencies.

```sh
npm ci
npm run check
npm test
npm run build
```

- **Without a server** — open `dist/PhotoUV.html` in a modern browser. It contains the app, styles, icons and both examples in a single file.
- **Static hosting** — serve `dist/` with relative paths. For a local preview run `npm run preview`. The hosted app works without further requests once loaded. Reopening its URL while offline depends on the browser. Use the single-file build for predictable offline access.
- **Development** — run `npm run dev`. Use synthetic data with development tools.

The production build includes a restrictive content security policy. The portable build authorizes only its bundled script and style hashes. Rebuild when changing any source files.

### Browser checks

The test server uses `127.0.0.1:4712`. Build first. The default configuration uses locally installed Chrome and Playwright's WebKit and Firefox.

```sh
npx playwright install webkit firefox
npm run test:e2e
```

For Playwright Chromium in place of Chrome, run `npx playwright install chromium` and set `PLAYWRIGHT_CHROMIUM_CHANNEL=chromium` for the test command. The browser suite covers both builds, the real file input with synthetic JPEGs, drag and drop, GPS masking, interrupted previews, reset, keyboard focus, touch emulation and automated accessibility checks. These tests do not establish support on every physical device.

## What the reader inspects

- JPEG header markers up to the first image scan, within 4 MiB and 1,024 segments. The reader does not validate the compressed image stream. Stored dimensions are reported before orientation.
- One EXIF APP1 segment, both TIFF byte orders, up to 512 entries per inspected directory and 1,024 bytes per text field. The reader follows only IFD0, the Exif IFD and the GPS IFD.
- GPS latitude, longitude and hemisphere references. Author, copyright, camera make and model, lens, software, orientation, original capture time, recorded UTC offset and modification time. No time zone is inferred.
- Recognizable XMP, other APP1, APP13 and JPEG comment segments are flagged without decoding their contents. Nested thumbnails, maker notes, IPTC and additional formats are outside scope.
- Optional browser preview within 16 MiB, 16 megapixels and 8,192 pixels per side. Unavailable previews do not erase header findings.

For a code review start with [JPEG marker handling](src/jpeg.ts), [EXIF field decoding](src/exif.ts), [local file access](src/source.ts) and [the comparison view](src/report.ts). The underlying formats are described in [ITU-T T.81, Annex B](https://www.w3.org/Graphics/JPEG/itu-t81.pdf) and the [CIPA Exif standards](https://www.cipa.jp/e/std/std-sec). Browser file access uses the [File API](https://developer.mozilla.org/en-US/docs/Web/API/File_API).

## Contributions and license

Use synthetic files in reports, tests and screenshots. Include the browser, build type, expected result and observed result. Avoid sending personal pictures or real GPS coordinates. Report sensitive problems privately to the maintainer.

Released under the [MIT license](LICENSE).

## UV Suite repositories

[TextUV](https://github.com/0x0DC/textuv-inspector) · [TabUV](https://github.com/0x0DC/tabuv) · [LinkUV](https://github.com/0x0DC/linkuv) · [FileUV](https://github.com/0x0DC/fileuv) · [PhotoUV](https://github.com/0x0DC/photouv)

The tools work independently. The UV Suite menu opens the other apps in new tabs without passing your input or results.
