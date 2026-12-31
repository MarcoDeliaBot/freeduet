# The Bot's computer installs the Playwright browsers (Chromium, Firefox, WebKit) and, for the member's shell, the
# `playwright` package at the same version (D175), plus the command-line tools the video
# maker (Cam) works with: ffmpeg (built here from the official source, D478), git and python3 with venv, plus the office toolkit (python-docx,
# openpyxl, python-pptx, pypdf, reportlab, pdfplumber, defusedxml) in its own virtual environment,
# `office-inspect`, our own read-only inspector (docs/design/office-files.md, slices S1 and S2), and headless
# LibreOffice with `office-convert`, our wrapper (slice S4, D61).
#
# The image tag and Playwright dependency must be pinned to the same exact version. Bump both or
# neither.
# D478 (docs/M1_PLAN.md section 409): the FFmpeg release the computer carries. The number and the commit of its tag
# move together.
ARG FFMPEG_VERSION=8.1.4

FROM node:24.18.1-bookworm-slim AS node-toolchain
FROM oven/bun:1.4.3@sha256:ec06c3b6cea04192ae6770c434f668ca41d343ad19fa6472216c7b48be39c598 AS bun-toolchain

# D478: FFmpeg from the official source at one pinned commit, because the distribution's 6.1 package has CVE-2026-8461
# (a heap write out of bounds in the MagicYUV decoder, fixed upstream from 8.1.2). Only what `make install` writes goes
# into the image: no compiler and no header. No `--enable-nonfree`. `--enable-gpl` for libx264, libx265 and vid.stab, so
# the binaries are GPL version 2 or later (NOTICE.md). `--disable-autodetect` means that the lines below are the whole
# list of what it links. `.git` is removed before the build, or FFmpeg names itself by the commit and not by its release.
FROM ubuntu:24.04 AS ffmpeg-build
ARG FFMPEG_VERSION
ARG FFMPEG_SHA=b591b1fc0f69af869a2462963b96ef8aeeb456b6
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates git build-essential nasm pkg-config \
      libass-dev libbz2-dev libdav1d-dev libfontconfig-dev libfreetype-dev libfribidi-dev libgnutls28-dev \
      libharfbuzz-dev liblzma-dev libmp3lame-dev libopus-dev libsnappy-dev libsvtav1enc-dev libvidstab-dev \
      libvorbis-dev libvpx-dev libwebp-dev libx264-dev libx265-dev libzimg-dev zlib1g-dev
RUN git init -q /tmp/ffmpeg-src \
  && git -C /tmp/ffmpeg-src fetch -q --depth 1 https://github.com/FFmpeg/FFmpeg "${FFMPEG_SHA}" \
  && git -C /tmp/ffmpeg-src checkout -q FETCH_HEAD \
  && test "$(git -C /tmp/ffmpeg-src rev-parse HEAD)" = "${FFMPEG_SHA}" \
  && cd /tmp/ffmpeg-src \
  && test "$(cat RELEASE)" = "${FFMPEG_VERSION}" \
  && rm -rf .git \
  && ./configure --prefix=/usr/local --disable-autodetect --enable-gpl --enable-shared --disable-static \
       --disable-doc --disable-debug --disable-ffplay \
       --enable-pthreads --enable-iconv --enable-zlib --enable-bzlib --enable-lzma --enable-gnutls \
       --enable-libx264 --enable-libx265 --enable-libvpx --enable-libsvtav1 --enable-libdav1d \
       --enable-libopus --enable-libvorbis --enable-libmp3lame --enable-libwebp --enable-libsnappy \
       --enable-libass --enable-libfreetype --enable-libharfbuzz --enable-libfontconfig --enable-libfribidi \
       --enable-libzimg --enable-libvidstab \
  && make -j"$(nproc)" \
  && make install DESTDIR=/out \
  && rm -rf /out/usr/local/include /out/usr/local/lib/pkgconfig /out/usr/local/share/ffmpeg/examples \
  && mkdir -p /out/usr/local/share/doc/ffmpeg \
  && cp LICENSE.md COPYING.GPLv2 /out/usr/local/share/doc/ffmpeg/ \
  && echo "FFmpeg ${FFMPEG_VERSION}, unmodified: https://github.com/FFmpeg/FFmpeg commit ${FFMPEG_SHA}" \
       > /out/usr/local/share/doc/ffmpeg/SOURCE

FROM ubuntu:24.04

ARG FFMPEG_VERSION
# The Bun image digest pins the amd64/arm64 release bytes, including if its tag changes.
ARG PLAYWRIGHT_VERSION=1.62.1
ENV BUN_INSTALL=/usr/local
ENV PATH="/usr/local/bin:${PATH}"
ENV DEBIAN_FRONTEND=noninteractive
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
COPY --from=node-toolchain /usr/local /usr/local
COPY --from=bun-toolchain /usr/local/bin/bun /usr/local/bin/bun
# The second group of packages is what the FFmpeg built above links (D478). Playwright's dependencies for Firefox and
# WebKit bring the distribution's FFmpeg libraries with them (`libavcodec60`, `gstreamer1.0-libav`), which have the same
# flaw, so they are removed again, and an apt preference keeps every later step from installing them. Firefox loads the
# `libavcodec` of the build above; WebKit decodes H.264 and AAC with GStreamer's openh264 and faad plugins.
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl unzip xz-utils \
      git python3 python3-venv \
      libass9 libbz2-1.0 libdav1d7 libfontconfig1 libfreetype6 libfribidi0 libgnutls30t64 libharfbuzz0b liblzma5 \
      libmp3lame0 libopus0 libsnappy1v5 libsvtav1enc1d1 libvidstab1.1 libvorbis0a libvorbisenc2 libvpx9 libwebp7 \
      libwebpmux3 libx264-164 libx265-199 libzimg2 zlib1g \
  && ln -s bun /usr/local/bin/bunx \
  && bunx --bun "playwright@${PLAYWRIGHT_VERSION}" install --with-deps chromium firefox webkit \
  && apt-get purge -y gstreamer1.0-libav libavcodec60 \
  && printf 'Package: ffmpeg gstreamer1.0-libav libavcodec60 libavcodec-extra60\nPin: release *\nPin-Priority: -1\n' \
       > /etc/apt/preferences.d/freeduet-no-distro-ffmpeg \
  && rm -rf /root/.cache /tmp/* /var/lib/apt/lists/*

# D478: `ffmpeg`, `ffprobe` and their libraries from the build stage. The check of them is near the end of this file,
# after every step that installs packages.
COPY --from=ffmpeg-build /out/usr/local /usr/local
RUN ldconfig && ffmpeg -version | head -n 1

# Build check for the browsers: Chromium, Firefox and WebKit (the engine Safari uses) must each be in the image, or the
# image fails to build. Playwright names each browser's folder after its revision, so this checks the folder names.
RUN ls -d /ms-playwright/chromium-* /ms-playwright/firefox-* /ms-playwright/webkit-* >/dev/null \
  && echo "browsers: $(ls /ms-playwright | tr '\n' ' ')"

# D175: the `playwright` package for the member's shell, at EXACTLY the version that installed the browsers above
# (the same ARG, never a second number), global (Bun puts it in $BUN_INSTALL/install/global/node_modules and the
# `playwright` command in /usr/local/bin) so that `require('playwright')`, `playwright --version` and `playwright test`
# find it with no network. `@playwright/test` is the same version, for tests written against it. `--ignore-scripts`
# says what Bun does anyway for dependencies (it runs no lifecycle script of a package); the browsers come from the
# install above, never from here. PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD comes after the browsers are installed (it would
# skip that install too): a `playwright install` a member types then downloads nothing and says why. NODE_PATH and these
# two variables are passed to the shell by `environmentForCommand` (src/shell.ts).
RUN bun install -g --ignore-scripts "playwright@${PLAYWRIGHT_VERSION}" "@playwright/test@${PLAYWRIGHT_VERSION}" \
  && rm -rf /usr/local/install/cache /root/.cache /tmp/*
ENV NODE_PATH=/usr/local/install/global/node_modules
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
COPY agent-computer/image-check/playwright-ready.cjs /opt/image-check/playwright-ready.cjs
# Build check: the package version and the /ms-playwright revisions must agree, and the package must load.
RUN node /opt/image-check/playwright-ready.cjs --expect "${PLAYWRIGHT_VERSION}" \
  && playwright --version

# The office toolkit: one virtual environment at /opt/office, built here because a Bot's computer cannot
# install anything when it runs (root with every capability dropped, no sudo). Every package is pinned to
# an exact version and to its release files' hashes; `--no-deps` and `--only-binary` mean pip installs
# exactly that list and builds nothing. The system `python3` is left alone: a member runs
# `office-python script.py` for the toolkit. `office-python` is a small wrapper script, not a symbolic
# link (a link does not find the environment from another directory). `office-inspect` is a stdlib-only
# program of ours that reads a file and reports it; it runs with the same Python, in isolated mode.
# Files deleted after the install, because they are under a licence we do not carry: the reportlab wheel's
# sample font DarkGarden (GPL with a font exception; nothing uses it) and two LGPL C header files in the
# lxml wheel (build headers, not linked; nothing needs them at run time). The last step runs the tools
# for real, so an image whose toolkit does not work fails to build.
# LibreOffice (MPL-2.0), headless: Writer, Calc and Impress cores from the distribution, nothing else (no Java,
# no GUI extras, no recommended packages). Installed, never copied or modified (docs/M1_PLAN.md section 41, D61).
# It is meant to be used through `office-convert`, which recalculates a sheet and makes a PDF. Its launchers are taken
# off PATH below (D85), so `soffice` and `libreoffice` are not commands here; the program stays at its own path.
RUN apt-get update && apt-get install -y --no-install-recommends \
      libreoffice-writer libreoffice-calc libreoffice-impress fonts-liberation fonts-dejavu-core \
  && find /usr/bin -maxdepth 1 -type l -lname '*libreoffice*' -delete \
  && rm -rf /root/.cache /tmp/* /var/lib/apt/lists/*

# D223: `rsvg-convert` (librsvg2-bin, from the distribution; LGPL-2.1+, installed and never modified) turns SVG into PNG
# for the members who draw (Lumi, Kai, Ada, Cam). Nothing else is added; the packages here are not pinned to a version
# (the distribution's own release is used, as for the lines above). The check runs it, so an image without it fails.
RUN apt-get update && apt-get install -y --no-install-recommends librsvg2-bin \
  && rm -rf /root/.cache /tmp/* /var/lib/apt/lists/* \
  && printf '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4" fill="red"/></svg>' \
     | rsvg-convert -f png | head -c 4 | grep -q PNG

COPY agent-computer/office-requirements.txt /opt/office-requirements.txt
RUN python3 -m venv /opt/office \
  && /opt/office/bin/pip install --no-cache-dir --require-hashes --no-deps --only-binary=:all: \
       --requirement /opt/office-requirements.txt \
  && find /opt/office -path '*/reportlab/fonts/DarkGarden*' -delete \
  && find /opt/office -path '*/lxml/includes/extlibs/*charset.h' -delete \
  && rm -rf /root/.cache
COPY agent-computer/office-inspect/office_inspect.py /usr/local/lib/office-inspect/office_inspect.py
COPY agent-computer/office-inspect/office-inspect agent-computer/office-inspect/office-python /usr/local/bin/
# `office-convert` (ours) is the intended way a member runs LibreOffice: two fixed jobs, `recalc` and `pdf`, after
# `office-inspect` has passed the file, with a throwaway profile, macros off and one overall limit of 105 seconds.
COPY agent-computer/office-convert/office_convert.py /usr/local/lib/office-convert/office_convert.py
COPY agent-computer/office-convert/office-convert /usr/local/bin/
RUN chmod 0755 /usr/local/bin/office-inspect /usr/local/bin/office-python /usr/local/bin/office-convert \
  && cd / \
  && office-python -c "import docx, openpyxl, pptx, pypdf, reportlab, pdfplumber, defusedxml, lxml.etree; docx.Document().save('/tmp/office-smoke.docx')" \
  && office-inspect /tmp/office-smoke.docx > /dev/null \
  && rm -f /tmp/office-smoke.docx
# Build check for LibreOffice: its version, then a real recalculation (a formula with no stored value must come out
# as 42.5, printed and in a kept copy) and a real PDF through `office-convert`, so an image whose LibreOffice does not work fails to build.
RUN /usr/lib/libreoffice/program/soffice --headless --version \
  && ! command -v soffice \
  && ! command -v libreoffice \
  && mkdir /tmp/lo-smoke && cd /tmp/lo-smoke \
  && office-python -c "import openpyxl, docx; w = openpyxl.Workbook(); s = w.active; s['A1'] = 10; s['A2'] = 32.5; s['A3'] = '=SUM(A1:A2)'; w.save('t.xlsx'); d = docx.Document(); d.add_heading('Smoke', 1); d.save('t.docx')" \
  && office-convert recalc t.xlsx | grep -q '"value": 42.5' \
  && office-convert recalc --keep t.xlsx > /dev/null \
  && office-convert pdf t.docx > /dev/null \
  && office-python -c "import openpyxl; v = openpyxl.load_workbook('t.recalculated.xlsx', data_only=True).active['A3'].value; assert v == 42.5, v; assert open('t.pdf', 'rb').read(5) == b'%PDF-'" \
  && cd / && rm -rf /tmp/lo-smoke /root/.cache

# The game-development library for Kai (docs/M1_PLAN.md section 107, D151): awesome-gamedev-agent-skills
# (Apache-2.0), fetched at one pinned commit, unmodified, into /opt/gamedev-skills. Only `router/`, `skills/`,
# LICENSE and NOTICE are kept (its repo-level scripts, tests, docs and .git are not shipped). The build fails if the
# fetched commit is not the pinned one or if LICENSE or NOTICE differ from the text that was reviewed on 25 November 2026.
# Only Kai's prompt names this folder. Moving the pin needs the same review again.
ARG GAMEDEV_SKILLS_SHA=c6ca6c41c839b68319ffc08430b99ab768debc32
ARG GAMEDEV_SKILLS_LICENSE_SHA256=6f82dcfeb95a1c0a0452180a3b16f21bf82111780018fed59d95a052b5b75f6c
ARG GAMEDEV_SKILLS_NOTICE_SHA256=2dcb65b1c5be24e5ba11e937f3996100f4e980d8cf8ac5b30ba1d70dae6c40f8
RUN git init -q /tmp/gamedev-src \
  && git -C /tmp/gamedev-src fetch -q --depth 1 https://github.com/gamedev-skills/awesome-gamedev-agent-skills "${GAMEDEV_SKILLS_SHA}" \
  && git -C /tmp/gamedev-src checkout -q FETCH_HEAD \
  && test "$(git -C /tmp/gamedev-src rev-parse HEAD)" = "${GAMEDEV_SKILLS_SHA}" \
  && cd /tmp/gamedev-src \
  && echo "${GAMEDEV_SKILLS_LICENSE_SHA256}  LICENSE" | sha256sum -c - \
  && echo "${GAMEDEV_SKILLS_NOTICE_SHA256}  NOTICE" | sha256sum -c - \
  && mkdir -p /opt/gamedev-skills \
  && cp -r router skills LICENSE NOTICE /opt/gamedev-skills/ \
  && chmod -R a-w /opt/gamedev-skills \
  && cd / && rm -rf /tmp/gamedev-src /root/.cache

# D222: Agent Reach's two pinned requirement files (hashes included), copied from the one source in the repository
# (examples/freeduet/agent-reach/) to a fixed read-only path, so Mark's install skill finds them in every computer.
# Nothing is installed here: the install is three commands the person approves one by one.
COPY examples/freeduet/agent-reach/build-requirements.txt examples/freeduet/agent-reach/requirements.txt /opt/agent-reach/
RUN chmod 0444 /opt/agent-reach/*.txt && chmod 0555 /opt/agent-reach

# D229: Lumi's Inkscape pilot. `inkscape` (from the distribution; GPL-2.0+, installed and never modified) is the program
# the CLI-Anything Inkscape command line drives, headless, for PDF export; the packages are not pinned to a version (the
# distribution's own release is used, as above). The build runs `inkscape --version`, so an image without it fails.
# Then the pilot's pinned, hash-checked requirement file is copied from its one source in the repository
# (examples/freeduet/lumi-inkscape/) to a fixed read-only path. Nothing is installed from it here: the install is
# three commands the person approves one by one (the skill inkscape-cli).
RUN apt-get update && apt-get install -y --no-install-recommends inkscape \
  && rm -rf /root/.cache /tmp/* /var/lib/apt/lists/* \
  && inkscape --version | grep -q Inkscape
COPY examples/freeduet/lumi-inkscape/requirements.txt /opt/lumi-inkscape/
RUN chmod 0444 /opt/lumi-inkscape/*.txt && chmod 0555 /opt/lumi-inkscape

# D421, D422: the starters (a shop window, a game, a shop, bookings), copied from the one source in the repository
# (examples/freeduet/starters/) to a fixed read-only path. A member copies one into its workspace and edits the copy;
# the copy is made with `--no-preserve=mode`, or it is read only too (the starters' README). The build fails if one of
# the four is missing.
COPY examples/freeduet/starters /opt/starters
RUN for s in shop-window game shop bookings; do test -s "/opt/starters/$s/index.html" && test -s "/opt/starters/$s/README.md" || exit 1; done \
  && find /opt/starters -type f -exec chmod 0444 {} + \
  && find /opt/starters -type d -exec chmod 0555 {} +

# D433: Cam's checks for a video that code draws (docs/M1_PLAN.md section 364): ours, one script and its rules,
# read only. It uses the image's Node, `playwright` package, Chromium and ffmpeg: nothing is installed or fetched.
# The build fails if the script cannot start the browser and read a page.
COPY agent-computer/video-check /opt/video-check
RUN chmod -R a-w /opt/video-check \
  && printf '<p>ready</p>' > /tmp/video-check.html \
  && node /opt/video-check/video-check.cjs text /tmp/video-check.html --static \
  && rm /tmp/video-check.html

# D439: diagrams as one HTML file (docs/M1_PLAN.md section 370): ours, one script, its notes and one example of each
# kind, read only. It uses the image's Node, `playwright` package and Chromium: nothing is installed or fetched.
# The build fails if an example cannot be written and pass its check at both widths.
COPY examples/freeduet/diagrams /opt/diagrams
RUN chmod -R a-w /opt/diagrams \
  && mkdir /tmp/diagrams \
  && for f in /opt/diagrams/examples/*.json; do node /opt/diagrams/diagram.cjs make "$f" "/tmp/diagrams/$(basename "$f" .json).html" || exit 1; done \
  && rm -rf /tmp/diagrams

# D423: ready editing tools for Cam (docs/M1_PLAN.md section 358): kajisho5/ffmpeg-skill (MIT), Python standard
# library only, over the `ffmpeg` and `python3` above (it asks for FFmpeg 6.1 or later and Python 3.10 or later; the
# image has the FFmpeg built above and ubuntu:24.04's Python 3.12). Fetched at one pinned commit, unmodified, into /opt/ffmpeg-skill. Only the parts
# that run are kept, plus package.json, which holds the version the tools report. The build fails if the fetched commit
# is not the pinned one or if LICENSE differs from the text reviewed on 23 December 2026. Only Cam's prompt and skill
# name this folder. Moving the pin needs the same review again.
ARG FFMPEG_SKILL_SHA=6e452fe4f3f1d15787a02c061e4a7736bf1fa2b6
ARG FFMPEG_SKILL_LICENSE_SHA256=7522b29e4d6e90f2a8fab15f07d224b1064c70692a872be9996ac1a88cf474e9
RUN git init -q /tmp/ffmpeg-skill-src \
  && git -C /tmp/ffmpeg-skill-src fetch -q --depth 1 https://github.com/kajisho5/ffmpeg-skill "${FFMPEG_SKILL_SHA}" \
  && git -C /tmp/ffmpeg-skill-src checkout -q FETCH_HEAD \
  && test "$(git -C /tmp/ffmpeg-skill-src rev-parse HEAD)" = "${FFMPEG_SKILL_SHA}" \
  && cd /tmp/ffmpeg-skill-src \
  && echo "${FFMPEG_SKILL_LICENSE_SHA256}  LICENSE" | sha256sum -c - \
  && mkdir -p /opt/ffmpeg-skill/references /opt/ffmpeg-skill/docs \
  && cp -r scripts templates mcp SKILL.md README.md LICENSE package.json /opt/ffmpeg-skill/ \
  && cp references/scripts.md references/architecture.md references/devices.md references/ci-platform-pitfalls.md \
     references/gotchas.md references/flags.md references/workflow.md references/report.md references/requests.md \
     references/timestamps.md /opt/ffmpeg-skill/references/ \
  && cp docs/contract.md /opt/ffmpeg-skill/docs/ \
  && chmod -R a-w /opt/ffmpeg-skill \
  && PYTHONDONTWRITEBYTECODE=1 python3 /opt/ffmpeg-skill/scripts/probe.py --help > /dev/null \
  && cd / && rm -rf /tmp/ffmpeg-skill-src /root/.cache

# D478: the build fails if `ffmpeg` or `ffprobe` is not the pinned release, if something the members use is missing, if a
# test clip cannot be made and measured, or if a `libavcodec` other than ours is in the image.
COPY agent-computer/image-check/ffmpeg-ready.sh /opt/image-check/ffmpeg-ready.sh
RUN sh /opt/image-check/ffmpeg-ready.sh "${FFMPEG_VERSION}" \
  && test "$(command -v ffmpeg)" = /usr/local/bin/ffmpeg \
  && ! dpkg-query -W -f='${Status}\n' libavcodec60 libavcodec-extra60 gstreamer1.0-libav 2>/dev/null | grep -q 'ok installed' \
  && test -z "$(find / -xdev -name 'libavcodec*.so*' ! -path '/usr/local/lib/libavcodec.so*')"

# D485 (docs/M1_PLAN.md section 416): the measuring script of the `reel-study` skill (Cam, Mark), ours, copied from the
# one source in the repository (examples/freeduet/reel-study/) to a fixed read-only path, so a member runs it with one
# short command and does not write it. It uses the `python3` and the `ffmpeg` above. The build fails if the file is not
# there or if Python cannot compile it. It is after the FFmpeg steps, so a change here leaves their layers cached.
COPY examples/freeduet/reel-study/reel_measure.py /opt/reel-study/
RUN test -s /opt/reel-study/reel_measure.py \
  && python3 -I -c 'import sys; compile(open(sys.argv[1], "rb").read(), sys.argv[1], "exec")' /opt/reel-study/reel_measure.py \
  && chmod 0444 /opt/reel-study/reel_measure.py && chmod 0555 /opt/reel-study

WORKDIR /app
# The lockfile as well as the manifest: `--frozen-lockfile` with no lockfile present resolves afresh
# and exits 0, so the file has to be here for the flag to mean anything.
COPY agent-computer/package.json agent-computer/bun.lock ./
RUN bun install --frozen-lockfile

COPY agent-computer/src ./src
# index.ts imports ../../shared/file-download at runtime (the other shared imports are type-only and
# erased), so the one file it needs goes where that path resolves from /app/src.
COPY shared/file-download.ts /shared/file-download.ts

# Durable working directory. Bot-produced files that must survive replacement live here.
RUN mkdir -p /workspace
ENV WORKSPACE_DIR=/workspace

ENV PORT=4100
EXPOSE 4100
# Readiness is exposed through Docker health so the supervisor need not know the network route.
HEALTHCHECK --interval=2s --timeout=3s --start-period=2s --retries=30 \
  CMD bun -e "const r = await fetch('http://localhost:4100/health'); process.exit(r.ok ? 0 : 1)"

CMD ["bun", "src/index.ts"]
