'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { writePackageFiles } = require('./build_a339x');

const standardPackage = 'headwindsim-aircraft-a330-900';
const buildRoot = path.resolve(__dirname, '../build-a339x');
const metadataName = 'a339x_build_info.json';
const locales = /^[a-z]{2,3}(?:-[a-z0-9]+)+\.locpak$/i;
const textAssets = /\.(?:cfg|flt|ini|xml|fx|gltf|html|js|css|svg|json5?|map|flags|txt)$/i;
const localAircraft = /^SimObjects\/Airplanes\/[^/]+\/aircraft\.cfg$/i;

function getIdentity(branch) {
    if (!branch?.trim()) {
        throw new Error('Provide the Git branch name for the development package.');
    }

    const slug = branch.toLowerCase().replace(/^(?:feat\/a339x-|a339x\/)/, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'branch';
    const suffix = crypto.createHash('sha256').update(branch).digest('hex').slice(0, 10);
    const id = `a339x-dev-${slug.slice(0, 23).replace(/-$/, '')}-${suffix}`;
    const label = slug.split('-').map((word) => word === 'efb' ? 'EFB' : word[0].toUpperCase() + word.slice(1)).join(' ');
    return { branch, id, label };
}

function* listFiles(directory, prefix = '') {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const relative = prefix + entry.name;
        if (entry.isDirectory()) {
            yield* listFiles(path.join(directory, entry.name), relative + '/');
        } else if (entry.isFile()) {
            yield relative;
        } else {
            throw new Error(`Unexpected entry in aircraft package: ${relative}`);
        }
    }
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function planPackage(sourceDir, id) {
    const excluded = new Set(['layout.json', 'manifest.json', 'install.json']);
    const sources = [...listFiles(sourceDir)].filter((file) => !excluded.has(file.toLowerCase()));
    const aliases = new Map([
        ['a339x_utils', `${id}_Utils`],
        ['headwind_a339x', `Headwind_${id}`],
    ]);

    for (const file of sources) {
        if (/\.(?:bin|pck|dds|wasm)$/i.test(file)) {
            const asset = path.join(sourceDir, file);
            if (fs.statSync(asset).size < 1024 && fs.readFileSync(asset).includes('https://git-lfs.github.com/spec/')) {
                throw new Error('Git LFS content is missing for ' + file);
            }
        }
        const aircraft = /^SimObjects\/Airplanes\/([^/]+)\//i.exec(file)?.[1];
        if (aircraft) {
            aliases.set(aircraft.toLowerCase(), `${aircraft}_${id}`);
        }
        if (/^effects\//i.test(file)) {
            const name = path.posix.basename(file).replace(/\..*$/, '');
            aliases.set(name.toLowerCase(), `${id}_${name}`);
        }
    }

    const identifiers = [...aliases.keys()].sort((a, b) => b.length - a.length).map(escapeRegex);
    const aliasPattern = new RegExp(`(?<![a-z0-9_-])(?:${identifiers.join('|')})(?![a-z0-9_-])`, 'gi');
    const rewriteAliases = (value) => value.replace(aliasPattern, (name) => aliases.get(name.toLowerCase()));
    const instrumentPathPattern = /(?<![A-Za-z0-9_-])A339X(?=[\\/])/g;
    const rewriteText = (content) => rewriteAliases(content)
        .replace(/\/VFS\/config\//g, `/VFS/config/${id}/`)
        .replace(/\/VFS\/(?=[^\r\n"'`]*_build_info\.json)/g, `/VFS/${id}/`)
        .replace(instrumentPathPattern, id);

    const destinations = new Set();
    const files = sources.map((from) => {
        let to;
        if (from === metadataName) {
            to = `${id}/${from}`;
        } else if (/^config\//i.test(from)) {
            to = from.replace(/^config\//i, `config/${id}/`);
        } else if (/^ContentInfo\/[^/]+\//i.test(from)) {
            to = from.replace(/^ContentInfo\/([^/]+)\//i, `ContentInfo/${id}-$1/`);
        } else if (locales.test(from)) {
            // The simulator recognizes the language code from the package's root filename.
            to = from;
        } else if (/^SimObjects\/Airplanes\/[^/]+\/sound\/[^/]+\.pck$/i.test(from)) {
            // Wwise bank names remain tied to the compiled sound data.
            to = from.replace(/^SimObjects\/Airplanes\/[^/]+/i, rewriteAliases);
        } else {
            to = rewriteAliases(from).replace(instrumentPathPattern, id);
        }

        if ((from === to && !locales.test(from)) || destinations.has(to.toLowerCase())) {
            throw new Error(`No unique package path for ${from}`);
        }
        destinations.add(to.toLowerCase());
        return { from, to };
    });

    return { files, rewriteText };
}

function labelAircraft(content, { id, label }) {
    let variations = 0;
    const result = content.replace(/^([ \t]*\[FLTSIM\.\d+\][^\r\n]*\r?\n)([\s\S]*?)(?=^[ \t]*\[|(?![\s\S]))/gmi, (unused, header, body) => {
        variations += 1;
        const eol = header.endsWith('\r\n') ? '\r\n' : '\n';
        const settings = new Map([
            ['title', (value) => `${value} [${id}]`],
            ['ui_type', (value) => `${value} [${label}]`],
            ['ui_createdby', (value) => `${value} / ${id}`],
        ]);
        let updated = body.replace(/^([ \t]*(title|ui_type|ui_createdby)[ \t]*=[ \t]*)(?:"([^"\r\n]*)"|([^";\r\n]*?))([ \t]*(?:;[^\r\n]*)?)(?=\r?$)/gmi,
            (line, setting, key, quoted, unquoted, comment) => {
                const name = key.toLowerCase();
                const format = settings.get(name);
                settings.delete(name);
                return format ? `${setting}"${format(quoted ?? unquoted)}"${comment}` : line;
            });

        if (settings.has('title')) {
            throw new Error(`A [FLTSIM.N] variation has no title in ${id}.`);
        }
        if (settings.has('ui_type') || settings.has('ui_createdby')) {
            updated = updated.trimEnd() + eol;
            if (settings.has('ui_type')) updated += `ui_type="A330neo [${label}]"${eol}`;
            if (settings.has('ui_createdby')) updated += `ui_createdby="Headwind Simulations / ${id}"${eol}`;
            updated += eol;
        }
        return header + updated;
    });

    if (variations === 0) {
        throw new Error(`No [FLTSIM.N] variations found for ${id}.`);
    }
    return result;
}

function packageDevelopmentBuild(identity, sourceDir, outputRoot, { legacyPresets = false } = {}) {
    const { id, label, branch } = identity;
    const dest = path.resolve(outputRoot, id);
    const { files, rewriteText } = planPackage(sourceDir, id);
    const manifest = JSON.parse(fs.readFileSync(path.join(sourceDir, 'manifest.json'), 'utf8'));
    const metadata = JSON.parse(fs.readFileSync(path.join(sourceDir, metadataName), 'utf8'));
    const backend = files.find(({ from }) => /\/panel\/extra-backend-a339x\.wasm$/i.test(from));
    const presetPath = 'a339x/a330-941/aircraft_preset_procedures.xml';

    if (!backend || !files.some(({ from }) => /\/A339X\/EFB\/efb\.js$/i.test(from))) {
        throw new Error('The input must be a complete A339X build with its WASM backend and EFB.');
    }
    const module = fs.readFileSync(path.join(sourceDir, backend.from));
    const legacy = !module.includes(Buffer.from(`./config/${id}/${presetPath}`));
    if (legacy && (!legacyPresets || !module.includes(Buffer.from(`./config/${presetPath}`)))) {
        throw new Error(`Build the A339X with --dev-package ${branch} to route the WASM aircraft presets correctly.`);
    }

    fs.mkdirSync(outputRoot, { recursive: true });
    const staging = fs.mkdtempSync(path.join(path.resolve(outputRoot), '.aircraft-'));
    try {
        for (const { from, to } of files) {
            const input = path.join(sourceDir, from);
            const output = path.join(staging, to);
            fs.mkdirSync(path.dirname(output), { recursive: true });
            if (from === metadataName) {
                fs.writeFileSync(output, JSON.stringify({ ...metadata, development_branch: branch, package_id: id }, null, 2));
            } else if (textAssets.test(from) && !/\/sound\/sound(?:ai)?\.xml$/i.test(from)) {
                const raw = fs.readFileSync(input);
                // Latin-1 preserves the original bytes of the legacy CFG and FX files.
                const utf16 = raw[0] === 255 && raw[1] === 254;
                const encoding = utf16 ? 'utf16le' : 'latin1';
                const content = rewriteText(raw.toString(encoding));
                fs.writeFileSync(output, localAircraft.test(from) ? labelAircraft(content, identity) : content, encoding);
            } else {
                fs.copyFileSync(input, output);
            }
        }
        if (legacy) {
            // Existing WASM modules read this alias from their own package root.
            const alias = path.join(staging, 'config', presetPath);
            fs.mkdirSync(path.dirname(alias), { recursive: true });
            fs.copyFileSync(path.join(sourceDir, 'config', presetPath), alias);
        }
        writePackageFiles(staging, { ...manifest, title: `A339X Dev - ${label}` });
        fs.renameSync(staging, dest);
    } finally {
        fs.rmSync(staging, { recursive: true, force: true });
    }
    return dest;
}

if (require.main === module) {
    try {
        const [command, branch, source, outputRoot] = process.argv.slice(2);
        if (command === '--id') {
            console.log(getIdentity(branch).id);
        } else if (command === '--plan') {
            const { id } = getIdentity(branch);
            const { files } = planPackage(path.resolve(source), id);
            console.log(JSON.stringify({ id, files }, null, 2));
        } else if (command === '--from-build') {
            console.log(packageDevelopmentBuild(getIdentity(branch), path.resolve(source), path.resolve(outputRoot)));
        } else if (command === '--from-existing') {
            console.log(packageDevelopmentBuild(getIdentity(branch), path.resolve(source), path.resolve(outputRoot), { legacyPresets: true }));
        } else {
            console.log(packageDevelopmentBuild(getIdentity(command), path.join(buildRoot, 'out', standardPackage), path.join(buildRoot, 'dev-packages')));
        }
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}

module.exports = { getIdentity, labelAircraft, packageDevelopmentBuild, planPackage };
