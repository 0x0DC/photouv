# PhotoUV privacy and boundaries

PhotoUV reads the JPEG files you explicitly choose or drop on the page. It does not scan folders or use the camera, location service, clipboard, external maps, account services or analytics. The app has no backend and sends no file names, metadata or image contents over the network.

## During inspection

- The reader slices up to 4 MiB from the chosen file. It looks for the first image's EXIF tags in the JPEG header. The preview uses the browser's image decoder on the local JPEG, subject to independent size limits. A small preview is painted onto a canvas.
- A file name, the preview, author and other readable fields can expose personal information to someone looking at your screen. GPS coordinates require a separate action. A coordinate written into a different field, an image or a file name can still be visible. Avoid screen sharing when checking private photos.
- The app does not use a remote geocoder, generate links from metadata, use file contents as browser URLs, write file data to logs or create persistent identifiers. It does not store results in cookies, local storage, IndexedDB, a service worker or the address bar.
- Reset aborts outstanding header reads, disregards pending preview results, releases canvas contents and removes the app's references to files and fields. Reloading starts an empty session. These actions cannot guarantee secure memory erasure, clear operating-system records or affect the original photo.

## Network and hosting

When you load a hosted version, its host can receive ordinary web requests for the application, including an IP address. The browser can cache application assets. Opening the self-contained `PhotoUV.html` locally avoids fetching the application from a website. The production version embeds the demonstration files and uses no third-party fonts, scripts or CDNs.

Opening the UV Suite menu works offline. Choosing another tool follows a fixed link to GitHub Pages in a new tab. Your browser contacts the destination host without sending a referrer, your input or your results.

A browser extension, a cloud-backed file picker, the operating system or a hosting provider can have its own behavior outside PhotoUV. A file picker may hand the browser a converted copy. Results apply only to the bytes the browser received.

## Interpreting a result

The lack of a displayed field does not prove that the file is anonymous. A supported JPEG may also carry XMP, IPTC, embedded thumbnails or other metadata that PhotoUV does not read. Dates and GPS values may have been edited. Images themselves can reveal addresses, signs or people. PhotoUV is a read-only inspector. It does not alter originals or create a stripped copy.
