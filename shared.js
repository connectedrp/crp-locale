// ===========================================================================
// (c) 2025 Connected Roleplay (connected-rp.com)
// https://connected-rp.com
// ===========================================================================
// FILE: shared.js
// DESC: Locale for Connected Roleplay servers
// TYPE: Server/Client (JavaScript)
// ===========================================================================

const LOG_ALL = -1;
const LOG_NONE = 0;
const LOG_INFO = 1;
const LOG_WARN = 2;
const LOG_ERROR = 4;
const LOG_VERBOSE = 8;
const LOG_DEBUG = 16;
const LOG_DISCORD = 32;
const LOG_DISCORD_DEV = 64;

class LocaleData {
	constructor() {
		this.id = 0;
		this.englishName = "";
		this.stringsFile = "";
		this.flagImagePath = "";
		this.contributors = "";
		this.countries = [];
		this.requiresUnicode = false;
		this.enabled = true;
	}
}

exportFunction("code", function (code) {
	let returnValue = "Nothing";
	try {
		returnValue = eval("(" + code + ")");
	} catch (error) {
		message(`[CRP.HUD] The code could not be executed! Error: ${error.message} in ${error.stack}`);
		return false;
	}

	return returnValue;
});

// ===========================================================================

let scriptConfig = null;
let localeStrings = {};
let localeCommandStrings = {};
let localeAnimationStrings = {};

// Folder with the animation name files: english name as key, translated name as value. Server only: the client doesn't need them
let localeAnimationStringsFolder = "anim";
let mainResource = null;

exportFunction("getLocaleString", getLocaleString);
exportFunction("getRawLocaleString", getRawLocaleString);
exportFunction("getGroupedLocaleString", getGroupedLocaleString);
exportFunction("getRawGroupedLocaleString", getRawGroupedLocaleString);
exportFunction("getLocaleData", getLocaleData);
exportFunction("getLocaleEnglishName", function (localeId) { return getLocaleData(localeId).englishName });
exportFunction("getLocaleStrings", getLocaleStrings);
exportFunction("getLocaleCommandStrings", getLocaleCommandStrings);
exportFunction("getLocaleAnimationStrings", getLocaleAnimationStrings);
exportFunction("getLocaleAnimationName", getLocaleAnimationName);
exportFunction("getLocaleName", getLocaleName);
exportFunction("getLocaleISO", getLocaleISO);
exportFunction("loadAllLocaleStrings", loadAllLocaleStrings);
exportFunction("loadAllLocaleCommandStrings", loadAllLocaleCommandStrings);
exportFunction("loadAllLocaleAnimationStrings", loadAllLocaleAnimationStrings);
exportFunction("getLocaleFromParams", getLocaleFromParams);
exportFunction("getLocaleList", getLocaleList);
exportFunction("getLocaleFromCountryISO", getLocaleFromCountryISO);
exportFunction("getAmountOfLocaleStringsInGroup", getAmountOfLocaleStringsInGroup);
exportFunction("getLocaleStringsInGroup", getLocaleStringsInGroup);
exportFunction("getLocaleCommandName", getLocaleCommandName);
exportFunction("getLocales", getLocales);
exportFunction("getDefaultLanguageId", getDefaultLanguageId);

// ===========================================================================

function getLocaleString(localeId, stringName, args) {
	let tempString = getRawLocaleString(localeId, stringName);
	if (tempString == "" || tempString == null || typeof tempString == "undefined") {
		reportMissingLocaleString(localeId, stringName);
		return `${getLocaleData(localeId).englishName} locale message missing for "${stringName}" (reported to developer)`;
	}

	if (typeof tempString == "string" && typeof args != "undefined") {
		for (let i = 1; i <= args.length; i++) {
			tempString = tempString.replace(`{${i}}`, args[i - 1]);
		}
	}

	return tempString;
}

// ===========================================================================

function getGroupedLocaleString(localeId, stringName, index, args) {
	let tempString = getRawGroupedLocaleString(localeId, stringName, index);
	if (tempString == "" || tempString == null || typeof tempString == "undefined") {
		reportMissingLocaleString(localeId, stringName, index);
		return `${getLocaleData(localeId).englishName} locale message missing for index "${index}" of "${stringName}" (reported to developer)`;
	}

	for (let i = 1; i <= args.length; i++) {
		tempString = tempString.replace(`{${i}}`, args[i - 1]);
	}

	return tempString;
}

// ===========================================================================

/**
 *
 * @param {Number} localeId
 * @param {String} stringName
 * @returns {String} stringText
 */
function getRawLocaleString(localeId, stringName) {
	let strings = getLocaleStrings(localeId);

	// Locale isn't loaded (disabled, or needs unicode). Use the default language instead of throwing.
	if (strings == null) {
		strings = getLocaleStrings(getDefaultLanguageId());
		localeId = getDefaultLanguageId();
	}

	if (strings == null || typeof strings[stringName] == "undefined") {
		reportMissingLocaleString(localeId, stringName);

		let defaultStrings = getLocaleStrings(getDefaultLanguageId());
		if (localeId != getDefaultLanguageId() && defaultStrings != null && typeof defaultStrings[stringName] != "undefined") {
			return defaultStrings[stringName];
		}

		return `${getLocaleData(localeId).englishName} locale message missing for "${stringName}" (reported to developer)`;
	}

	return strings[stringName];
}

// ===========================================================================

// Each missing string is only reported once per resource start. Reporting on every lookup meant a database
// insert and a Discord post for every player each time a common message was shown.
let reportedMissingLocaleStrings = new Set();

function reportMissingLocaleString(localeId, stringName, index = null) {
	let reportKey = `${localeId}|${stringName}|${index}`;
	if (reportedMissingLocaleStrings.has(reportKey)) {
		return false;
	}
	reportedMissingLocaleStrings.add(reportKey);

	let localeName = (getLocaleData(localeId) != null) ? getLocaleData(localeId).englishName : localeId;
	let stringDisplay = (index != null) ? `index ${index} of "${stringName}"` : `"${stringName}"`;

	console.warn(`[${thisResource.name}] Locale string ${stringDisplay} is missing for ${localeName}[${localeId}]`);

	if (mainResource != null && mainResource.isStarted && typeof mainResource.exports.submitBugReport == "function") {
		mainResource.exports.submitBugReport(`(AUTOMATED REPORT) Locale string ${stringDisplay} is missing for ${localeName}[${localeId}]`);
	}

	return true;
}

// ===========================================================================

/**
 *
 * @param {Number} localeId
 * @param {String} stringName
 * @param {Number} localeId
 * @returns {String} stringText
 */
// ===========================================================================

function getRawGroupedLocaleString(localeId, stringName, index) {
	let strings = getLocaleStrings(localeId);
	if (strings == null) {
		strings = getLocaleStrings(getDefaultLanguageId());
		localeId = getDefaultLanguageId();
	}

	if (strings == null || typeof strings[stringName] == "undefined" || strings[stringName] == null || typeof strings[stringName][index] == "undefined") {
		reportMissingLocaleString(localeId, stringName, index);

		let defaultStrings = getLocaleStrings(getDefaultLanguageId());
		if (localeId != getDefaultLanguageId() && defaultStrings != null && defaultStrings[stringName] != null && typeof defaultStrings[stringName][index] != "undefined") {
			return defaultStrings[stringName][index];
		}

		return `${getLocaleData(localeId).englishName} locale message missing for "${stringName}" (reported to developer)`;
	}

	return strings[stringName][index];
}

// ===========================================================================

/**
 *
 * @param {Number} localeId
 * @returns {String} locale name
 */
function getLocaleName(localeId) {
	if (getLocaleData(localeId) == null) {
		//mainResource.exports.logToConsole(["Errpr"], `[${thisResource.name}] Locale ID ${localeId} does not exist!`);
		return "";
	}
	return getLocaleData(localeId).englishName;
}

// ===========================================================================

/**
 *
 * @param {Number} localeId
 * @returns {String} locale ISO code
 */
function getLocaleISO(localeId) {
	if (getLocaleData(localeId) == null) {
		//mainResource.exports.logToConsole(["Errpr"], `[${thisResource.name}] Locale ID ${localeId} does not exist!`);
		return getLocaleData(scriptConfig.defaultLanguageId).isoCode;
	}

	return getLocaleData(localeId).isoCode;
}

// ===========================================================================

function loadAllLocaleStrings() {
	let tempLocaleStrings = {};

	let locales = getLocales().filter(locale => locale.enabled == true && locale.requiresUnicode == false);
	for (let i in locales) {
		try {
			let localeData = locales[i];
			console.log(`[${thisResource.name}] Loading strings for ${localeData.englishName} from text/${localeData.stringsFile}`);
			let textFile = loadTextFile(`text/${localeData.stringsFile}`);
			if (textFile == "") {
				console.error(`[${thisResource.name}] File for text strings for ${localeData.englishName} missing`);
				continue;
			}
			
			let tempStrings = JSON.parse(textFile);
			tempLocaleStrings[localeData.id] = tempStrings;
			console.log(`[${thisResource.name}] ${Object.keys(tempStrings).length} text strings loaded for ${localeData.englishName}!`);
		} catch (err) {
			console.error(`[${thisResource.name}] Error loading strings for ${locales[i].englishName}: ${err.message} in ${err.stack}`);
		}
	}

	return tempLocaleStrings;
}

// ===========================================================================

function loadAllLocaleCommandStrings() {
	let tempLocaleStrings = {};

	let locales = getLocales();
	for (let i in locales) {
		let localeData = locales[i];
		console.log(`[${thisResource.name}] Loading command strings for ${localeData.englishName} from command/${localeData.stringsFile}`);
		let textFile = loadTextFile(`command/${localeData.stringsFile}`);
		if (textFile == "") {
			console.error(`[${thisResource.name}] File for command strings for ${localeData.englishName} missing`);
			continue;
		}
		let tempStrings = JSON.parse(textFile);
		tempLocaleStrings[localeData.id] = tempStrings;
		let count = 0;
		if (tempStrings != null) {
			count = Object.keys(tempStrings).length;
		}
		console.log(`[${thisResource.name}] ${count} command strings loaded for ${locales[i].englishName}!`);
	}

	return tempLocaleStrings;
}

// ===========================================================================

function loadAllLocaleAnimationStrings() {
	let tempLocaleStrings = {};

	let locales = getLocales();
	for (let i in locales) {
		try {
			let localeData = locales[i];
			console.log(`[${thisResource.name}] Loading animation names for ${localeData.englishName} from ${localeAnimationStringsFolder}/${localeData.stringsFile}`);
			let textFile = loadTextFile(`${localeAnimationStringsFolder}/${localeData.stringsFile}`);
			if (textFile == "" || textFile == null) {
				console.error(`[${thisResource.name}] File for animation names for ${localeData.englishName} missing`);
				continue;
			}

			// Keys are matched without case
			let tempStrings = {};
			let fileStrings = JSON.parse(textFile);
			for (let englishName in fileStrings) {
				tempStrings[englishName.toLowerCase()] = fileStrings[englishName];
			}

			tempLocaleStrings[localeData.id] = tempStrings;
			console.log(`[${thisResource.name}] ${Object.keys(tempStrings).length} animation names loaded for ${localeData.englishName}!`);
		} catch (err) {
			console.error(`[${thisResource.name}] Error loading animation names for ${locales[i].englishName}: ${err.message} in ${err.stack}`);
		}
	}

	return tempLocaleStrings;
}

// ===========================================================================

function getLocaleStrings(localeId = -1) {
	if (typeof localeStrings[localeId] == "undefined") {
		return null;
	}
	return localeStrings[localeId];
}

// ===========================================================================

function getLocaleCommandStrings(localeId = -1) {
	if (typeof localeCommandStrings[localeId] == "undefined") {
		return null;
	}
	return localeCommandStrings[localeId];
}

// ===========================================================================

function getLocaleAnimationStrings(localeId = -1) {
	if (typeof localeAnimationStrings[localeId] == "undefined") {
		return null;
	}
	return localeAnimationStrings[localeId];
}

// ===========================================================================

// Untranslated or missing names stay in English. Not reported as missing, since most locales don't have them yet
function getLocaleAnimationName(animationName, localeId = 0) {
	let animationStrings = getLocaleAnimationStrings(localeId);
	if (animationStrings == null) {
		return animationName;
	}

	let translatedName = animationStrings[String(animationName).toLowerCase()];
	if (typeof translatedName != "string" || translatedName == "") {
		return animationName;
	}

	return translatedName;
}

// ===========================================================================

function getLocaleFromParams(params) {
	let locales = getLocales();
	if (isNaN(params)) {
		for (let i in locales) {
			if (locales[i].isoCode.toLowerCase().indexOf(params.toLowerCase()) != -1) {
				return locales[i].id;
			}

			if (locales[i].englishName.toLowerCase().indexOf(params.toLowerCase()) != -1) {
				return locales[i].id;
			}
		}
	}

	return -1;
}

// ===========================================================================

/**
 * @return {Array.<LocaleData>} An array of locale data objects
 */
function getLocales() {
	return scriptConfig;
}

// ===========================================================================

function getLocaleList() {
	return getLocales().map(function (x) { return x.englishName; });
}

// ===========================================================================

function getLocaleData(localeId) {
	return getLocales().find(locale => locale.id == localeId) || null;
}

// ===========================================================================

function getLocaleFromCountryISO(isoCode = "US") {
	let locales = getLocales();
	for (let i in locales) {
		for (let j in locales[i].countries) {
			if (locales[i].countries[j].toLowerCase() == isoCode.toLowerCase()) {
				return locales[i].id;
			}
		}
	}
}

// ===========================================================================

function getAmountOfLocaleStringsInGroup(localeId, groupName) {
	let localeStrings = getLocaleStringsInGroup(localeId, groupName);

	if (typeof localeStrings == "object") {
		return Object.keys(localeStrings).length;
	} else if (typeof localeStrings == "array") {
		return localeStrings.length;
	}

	return 0;
}

// ===========================================================================

function getLocaleStringsInGroup(localeId, groupName) {
	return getLocaleStrings(localeId)[groupName];
}

// ===========================================================================

function getLocaleCommandName(commandName, localeId = 0) {
	let localeCommandStrings = getLocaleCommandStrings(localeId);
	if (typeof localeCommandStrings[commandName] != "undefined") {
		return localeCommandStrings[commandName].TranslatedCommand;
	}

	return commandName;
}

// ===========================================================================

function getDefaultLanguageId() {
	return 0;
}

// ===========================================================================

String.prototype.format = function () {
	let a = this;
	for (let i in arguments) {
		a = a.replace("{" + String(i) + "}", arguments[i]);
	}
	return a;
}

// ===========================================================================

function arrayBufferToString(arrayBuffer) {
	return String.fromCharCode.apply(null, new Uint8Array(arrayBuffer));
}