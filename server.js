// ===========================================================================
// Connected Roleplay
// https://connected-rp.com
// ===========================================================================
// FILE: server.js
// DESC: Locale for Connected Roleplay servers
// TYPE: Server (JavaScript)
// ===========================================================================

"use strict";

let translatorConfig = null;
let cachedTranslations = [];

exportFunction("isTranslationCached", isTranslationCached);
exportFunction("translateMessage", function (fromLocale, toLocale, messageText, doNotTranslate = false, callback) {
	translateMessage(messageText, fromLocale, toLocale, doNotTranslate, callback);
});
exportFunction("getTranslateURL", function () { return (translatorConfig != null) ? translatorConfig.translateURL : ""; });
exportFunction("getTranslateAPIEmail", function () { return (translatorConfig != null) ? translatorConfig.apiEmail : ""; });

// ===========================================================================

bindEventHandler("OnResourceStart", thisResource, function (event, resource) {
	mainResource = findResourceByName("crp-gamemode") || findResourceByName("crp-gamemode-test") || findResourceByName("zs-gamemode");

	try {
		let configFile = loadTextFile("config/config.json");
		scriptConfig = JSON.parse(configFile);
		if (scriptConfig == null) {
			console.log(`[${thisResource.name}] Could not load config/config.json. Resource stopping ...`);
			thisResource.stop();
			return false;
		}

		let configFile2 = loadTextFile("config/translator.json");
		translatorConfig = JSON.parse(configFile2);
		if (translatorConfig == null) {
			console.log(`[${thisResource.name}] Could not load config/translator.json. Automatic translator will NOT be available!`);
		}

		localeStrings = loadAllLocaleStrings();
		localeCommandStrings = loadAllLocaleCommandStrings();
		localeAnimationStrings = loadAllLocaleAnimationStrings();
		console.log(`[${thisResource.name}] All locale text, command and animation strings loaded!`);
	} catch (e) {
		console.error(`${e.message} in ${e.stack}`);
	}
});

// ===========================================================================

function checkCommandLocaleStrings(commands) {
	for (let i in commands) {
		let found = localeCommandStrings.some(lcs => {
			if (lcs.Command.toLowerCase().indexOf(commands[i].toLowerCase()) != -1) {
				return true;
			}
		});

		if (!found) {
			localeCommandStrings.push({
				Command: commands[i].Command,
				TranslatedCommand: commands[i].Command,
				Description: commands[i].Description,
				Parameters: commands[i].Parameters,
			});
		}
	}

	// Remove locale command strings that are not in the commands list
	// This is to ensure that we only keep the commands that are currently available
	for (let i in localeCommandStrings) {
		let notFound = commands.some(cmd => {
			if (cmd.Command.toLowerCase().indexOf(localeCommandStrings[i].Command.toLowerCase()) == -1) {
				return true;
			}
		});

		if (notFound) {
			localeCommandStrings.splice(i, 1);
		}
	}

	// Save the updated locale command strings
	saveCommandLocaleStrings(localeCommandStrings);
	localeCommandStrings = localeCommandStrings;
}

// ===========================================================================

function saveCommandLocaleStrings(localeCommandStrings) {
	for (let i in localeCommandStrings) {
		let lcs = localeCommandStrings[i];
		saveTextFile(`locale / command / ${lcs.Locale}.json`, JSON.stringify(lcs));
	}
}

// ===========================================================================

function isTranslationCached(messageText, translateFrom, translateTo) {
	for (let i in cachedTranslations[translateFrom][translateTo]) {
		if (cachedTranslations[translateFrom][translateTo][i][0] == messageText) {
			return true;
		}
	}

	return false;
}

// ===========================================================================

function translateMissingTextStrings() {
	getLocales().forEach((locale) => {
		if (locale.id == getDefaultLanguageId()) {
			console.log(`[${thisResource.name}] NOT checking locale strings for ${locale.englishName} (${locale.id}) because it's English`);
			return false;
		}

		console.log(`[${thisResource.name}] Checking locale strings for ${locale.englishName} (${locale.id})`);
		Object.keys(getLocaleStrings(locale.id)).forEach(key => {
			//if (getLocaleStrings(getDefaultLanguageId())[key] == undefined) {
			//	console.log(`[${thisResource.name}] Locale ${locale.name} string '${getLocaleStrings(locale.id)[key]}' does NOT exist in English key!`);
			//}
			if (typeof getLocaleStrings(locale.id)[key] == "string") {
				if (getLocaleStrings(locale.id)[key] === getLocaleStrings(getDefaultLanguageId())[key] && getLocaleStrings(getDefaultLanguageId())[key].toUpperCase().indexOf("DO NOT TRANSLATE") == -1) {
					translateMessage(getLocaleStrings(getDefaultLanguageId())[key], getLocaleData(getDefaultLanguageId()).isoCode, locale.isoCode, false, (translatedText) => {
						if (translatedText == null) {
							console.error(`[${thisResource.name}] Locale ${locale.name} string ${key} is still in English. Attempted translation returned NULL!`);
						} else {
							console.log(`[${thisResource.name}] Locale ${locale.name} string ${key} is still in English. Translated to '${translatedText}'`);
							getLocaleStrings(locale.id)[key] = translatedText;
						}
					});
				}
			} else if (typeof getLocaleStrings(locale.id)[key] == "object") {
				Object.keys(getLocaleStrings(locale.id)[key]).forEach(key2 => {
					if (getLocaleStrings(locale.id)[key][key2] === getLocaleStrings(getDefaultLanguageId())[key][key2] && getLocaleStrings(getDefaultLanguageId())[key][key2].toUpperCase().indexOf("DO NOT TRANSLATE") == -1) {
						translateMessage(getLocaleStrings(getDefaultLanguageId())[key][key2], getLocaleData(getDefaultLanguageId()).isoCode, locale.isoCode, false, (translatedText) => {
							if (translatedText == null) {
								console.error(`[${thisResource.name}] Locale ${locale.name} string ${key}/${key2} is still in English. Attempted translation returned NULL!`);
							} else {
								console.log(`[${thisResource.name}] Locale ${locale.name} string ${key}/${key2} is still in English. Translated to '${translatedText}'`);
								getLocaleStrings(locale.id)[key][key2] = translatedText;
							}
						});
					}
				});
			}
		});
	});
}

// ===========================================================================

function saveMissingTranslations() {
	getLocales().forEach((locale) => {
		saveTextFile(`text/${locale.stringsFile}`, JSON.stringify(getLocaleStrings(locale.id), null, '\t'));
	});
}

// ===========================================================================

// Calls callback(translatedText) when done. No promise: the server never runs promise callbacks (.then), so they'd never fire
function translateMessage(messageText, translateFrom = "en", translateTo = "en", doNotTranslate = false, callback) {
	if (translateFrom == translateTo) {
		callback(messageText);
		return;
	}

	if (typeof cachedTranslations[translateFrom] == "undefined") {
		cachedTranslations[translateFrom] = {};
	}

	if (typeof cachedTranslations[translateFrom][translateTo] == "undefined") {
		cachedTranslations[translateFrom][translateTo] = [];
	}

	for (let i in cachedTranslations[translateFrom][translateTo]) {
		if (cachedTranslations[translateFrom][translateTo][i][0] == messageText) {
			console.warn(`[${thisResource.name}] Using existing translation for ${translateFrom} to ${translateTo}: ${messageText} (${cachedTranslations[translateFrom][translateTo][i][1]}`);
			callback(cachedTranslations[translateFrom][translateTo][i][1]);
			return;
		}
	}

	console.log(`[${thisResource.name}] Attempting translation (From: ${translateFrom}, To: ${translateTo}, Message: ${messageText}`);

	let thisTranslationURL = translatorConfig.translateURL.format(encodeURI(messageText), translateFrom, translateTo, translatorConfig.apiEmail);
	httpGet(
		thisTranslationURL,
		"",
		function (data) {
			data = arrayBufferToString(data);
			//tdata = data.substr(0, data.lastIndexOf("}")+1);
			let translationData = null;
			try {
				translationData = JSON.parse(data);
			} catch (e) {
				console.error(`[${thisResource.name}] Error parsing translation data (From: ${translateFrom}, To: ${translateTo}, Message: ${messageText}, URL: ${thisTranslationURL}). Error: ${e} in ${e.stack}`);
				callback(messageText);
				return;
			}

			cachedTranslations[translateFrom][translateTo].push([messageText, translationData.responseData.translatedText]);
			console.log(`[${thisResource.name}] Translation complete: ${translationData.responseData.translatedText}`);
			callback(translationData.responseData.translatedText == messageText ? null : translationData.responseData.translatedText);
			return;
		},
		function (data) {
		}
	);
}