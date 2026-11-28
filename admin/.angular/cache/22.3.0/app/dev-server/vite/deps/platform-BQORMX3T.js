import { n as _defineProperty } from "./objectSpread2-7HcptuV8.js";
import { da as ɵɵdefineInjector } from "./_resource-chunk-BDn7tGmL.js";
import { Ai as setClassMetadata, Nn as NgModule, Wa as ɵɵdefineNgModule } from "./core-kAmoMmf0.js";
// node_modules/@angular/cdk/fesm2022/platform.mjs
var _PlatformModule;
var PlatformModule = class {};
_PlatformModule = PlatformModule;
_defineProperty(PlatformModule, "ɵfac", function PlatformModule_Factory(__ngFactoryType__) {
	return new (__ngFactoryType__ || _PlatformModule)();
});
_defineProperty(PlatformModule, "ɵmod", /*@__PURE__*/ ɵɵdefineNgModule({ type: _PlatformModule }));
_defineProperty(PlatformModule, "ɵinj", /*@__PURE__*/ ɵɵdefineInjector({}));
(() => {
	(typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(PlatformModule, [{
		type: NgModule,
		args: [{}]
	}], null, null);
})();
var supportedInputTypes;
var candidateInputTypes = [
	"color",
	"button",
	"checkbox",
	"date",
	"datetime-local",
	"email",
	"file",
	"hidden",
	"image",
	"month",
	"number",
	"password",
	"radio",
	"range",
	"reset",
	"search",
	"submit",
	"tel",
	"text",
	"time",
	"url",
	"week"
];
function getSupportedInputTypes() {
	if (supportedInputTypes) return supportedInputTypes;
	if (typeof document !== "object" || !document) {
		supportedInputTypes = new Set(candidateInputTypes);
		return supportedInputTypes;
	}
	let featureTestInput = document.createElement("input");
	supportedInputTypes = new Set(candidateInputTypes.filter((value) => {
		featureTestInput.setAttribute("type", value);
		return featureTestInput.type === value;
	}));
	return supportedInputTypes;
}
export { getSupportedInputTypes as t };
