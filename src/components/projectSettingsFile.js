import { getDraftSettings } from './browserDraft';
import patterns from '../patterns/patterns';
import dashstroke from '../patterns/dashstroke';

const format = 'braillerap-design-settings';

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function validPatternMap(map, size) {
    return isRecord(map) && Object.values(map).every(value => {
        const index = Number(value);
        return (typeof value === 'number' || (typeof value === 'string' && /^-?\d+$/.test(value)))
            && Number.isInteger(index) && index >= -1 && index < size;
    });
}

function measure(value, minimum, maximum) {
    const number = Number(value);
    if ((typeof value !== 'number' && typeof value !== 'string') || !Number.isFinite(number)
        || number < minimum || number > maximum)
        throw new Error('Invalid design measurement');
    return number;
}

function readPresetList(list, index, readDimensions) {
    if (!Array.isArray(list) || !Number.isInteger(index) || index < 0 || index >= list.length)
        throw new Error('Invalid preset selection');
    return list.map(preset => {
        if (typeof preset?.name !== 'string' || typeof preset.lock !== 'boolean')
            throw new Error('Invalid preset');
        return { name: preset.name, lock: preset.lock, ...readDimensions(preset) };
    });
}

export function exportProjectSettings(context) {
    return JSON.stringify({ format, version: 1, settings: getDraftSettings(context) }, null, 2);
}

export function importProjectSettings(source, louis) {
    const file = JSON.parse(source);
    if (file?.format !== format || file.version !== 1)
        throw new Error('Unsupported design settings file');
    const settings = file.settings;
    const params = settings?.params;
    if (!isRecord(params?.Paper) || typeof params.louisfilecheck !== 'string'
        || !validPatternMap(settings.fillPatterns, patterns.length)
        || !validPatternMap(settings.strokePatterns, patterns.length)
        || !validPatternMap(settings.dashStyles, dashstroke.length)
        || ![0, 1].includes(settings.fillRule) || typeof settings.forceEdge !== 'boolean')
        throw new Error('Invalid design settings');

    const table = params.louisfilecheck;
    const tables = Array.from({ length: louis.get_table_nbr() }, (_, index) => louis.get_table_fname(index));
    if (!tables.includes(table))
        throw new Error('Unavailable Braille table');

    const paperDimensions = preset => ({
        width: measure(preset.width ?? preset.usablewidth, 1, 420),
        height: measure(preset.height ?? preset.usableheight, 1, 550),
    });
    const spacing = value => measure(value, 0.1, 550);
    const { Paper, SizeIndex, UsableSizeIndex, VectorIndex } = params;
    return {
        params: {
            Paper: {
                ...paperDimensions(Paper),
                usablewidth: measure(Paper.usablewidth, 1, 420),
                usableheight: measure(Paper.usableheight, 1, 550),
            },
            PaperSize: readPresetList(params.PaperSize, SizeIndex, paperDimensions),
            PaperUsableSize: readPresetList(params.PaperUsableSize, UsableSizeIndex, paperDimensions),
            VectorSteps: readPresetList(params.VectorSteps, VectorIndex, preset => ({ step: spacing(preset.step) })),
            SizeIndex, UsableSizeIndex, VectorIndex,
            stepvectormm: spacing(params.stepvectormm),
            louisfilecheck: table,
        },
        fillPatterns: settings.fillPatterns,
        strokePatterns: settings.strokePatterns,
        dashStyles: settings.dashStyles,
        fillRule: settings.fillRule,
        forceEdge: settings.forceEdge,
    };
}
