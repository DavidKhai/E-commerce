import { n as _defineProperty, t as _objectSpread2 } from "./objectSpread2-7HcptuV8.js";
import { Sn as effect, Wi as signal, Yr as isSignal } from "./_resource-chunk-BDn7tGmL.js";
import { Hn as QueryList } from "./core-kAmoMmf0.js";
import { Qn as Subject, Tt as debounceTime, Xt as filter, m as tap, ur as Subscription, vn as map } from "./esm5-Doa4YBQt.js";
import { t as hasModifierKey } from "./keycodes-DL40huTC.js";
// node_modules/@angular/cdk/fesm2022/_typeahead-chunk.mjs
var DEFAULT_TYPEAHEAD_DEBOUNCE_INTERVAL_MS = 200;
var Typeahead = class {
	constructor(initialItems, config) {
		_defineProperty(this, "_letterKeyStream", new Subject());
		_defineProperty(this, "_items", []);
		_defineProperty(this, "_selectedItemIndex", -1);
		_defineProperty(this, "_pressedLetters", []);
		_defineProperty(this, "_skipPredicateFn", void 0);
		_defineProperty(this, "_selectedItem", new Subject());
		_defineProperty(this, "selectedItem", this._selectedItem);
		const typeAheadInterval = typeof (config === null || config === void 0 ? void 0 : config.debounceInterval) === "number" ? config.debounceInterval : DEFAULT_TYPEAHEAD_DEBOUNCE_INTERVAL_MS;
		if (config === null || config === void 0 ? void 0 : config.skipPredicate) this._skipPredicateFn = config.skipPredicate;
		if ((typeof ngDevMode === "undefined" || ngDevMode) && initialItems.length && initialItems.some((item) => typeof item.getLabel !== "function")) throw new Error("KeyManager items in typeahead mode must implement the `getLabel` method.");
		this.setItems(initialItems);
		this._setupKeyHandler(typeAheadInterval);
	}
	destroy() {
		this._pressedLetters = [];
		this._letterKeyStream.complete();
		this._selectedItem.complete();
	}
	setCurrentSelectedItemIndex(index) {
		this._selectedItemIndex = index;
	}
	setItems(items) {
		this._items = items;
	}
	handleKey(event) {
		const keyCode = event.keyCode;
		if (event.key && event.key.length === 1) this._letterKeyStream.next(event.key.toLocaleUpperCase());
		else if (keyCode >= 65 && keyCode <= 90 || keyCode >= 48 && keyCode <= 57) this._letterKeyStream.next(String.fromCharCode(keyCode));
	}
	isTyping() {
		return this._pressedLetters.length > 0;
	}
	reset() {
		this._pressedLetters = [];
	}
	_setupKeyHandler(typeAheadInterval) {
		this._letterKeyStream.pipe(tap((letter) => this._pressedLetters.push(letter)), debounceTime(typeAheadInterval), filter(() => this._pressedLetters.length > 0), map(() => this._pressedLetters.join("").toLocaleUpperCase())).subscribe((inputString) => {
			for (let i = 1; i < this._items.length + 1; i++) {
				var _this$_skipPredicateF, _item$getLabel;
				const index = (this._selectedItemIndex + i) % this._items.length;
				const item = this._items[index];
				if (!((_this$_skipPredicateF = this._skipPredicateFn) === null || _this$_skipPredicateF === void 0 ? void 0 : _this$_skipPredicateF.call(this, item)) && ((_item$getLabel = item.getLabel) === null || _item$getLabel === void 0 ? void 0 : _item$getLabel.call(item).toLocaleUpperCase().trim().indexOf(inputString)) === 0) {
					this._selectedItem.next(item);
					break;
				}
			}
			this._pressedLetters = [];
		});
	}
};
// node_modules/@angular/cdk/fesm2022/_list-key-manager-chunk.mjs
var ListKeyManager = class {
	constructor(_items, injector) {
		_defineProperty(this, "_items", void 0);
		_defineProperty(this, "_activeItemIndex", signal(-1, ...ngDevMode ? [{ debugName: "_activeItemIndex" }] : []));
		_defineProperty(this, "_activeItem", signal(null, ...ngDevMode ? [{ debugName: "_activeItem" }] : []));
		_defineProperty(this, "_wrap", false);
		_defineProperty(this, "_typeaheadSubscription", Subscription.EMPTY);
		_defineProperty(this, "_itemChangesSubscription", void 0);
		_defineProperty(this, "_vertical", true);
		_defineProperty(this, "_horizontal", null);
		_defineProperty(this, "_allowedModifierKeys", []);
		_defineProperty(this, "_homeAndEnd", false);
		_defineProperty(this, "_pageUpAndDown", {
			enabled: false,
			delta: 10
		});
		_defineProperty(this, "_effectRef", void 0);
		_defineProperty(this, "_typeahead", void 0);
		_defineProperty(this, "_skipPredicateFn", (item) => item.disabled);
		_defineProperty(this, "tabOut", new Subject());
		_defineProperty(this, "change", new Subject());
		this._items = _items;
		if (_items instanceof QueryList) this._itemChangesSubscription = _items.changes.subscribe((newItems) => this._itemsChanged(newItems.toArray()));
		else if (isSignal(_items)) {
			if (!injector && (typeof ngDevMode === "undefined" || ngDevMode)) throw new Error("ListKeyManager constructed with a signal must receive an injector");
			this._effectRef = effect(() => this._itemsChanged(_items()), _objectSpread2(_objectSpread2({}, ngDevMode ? { debugName: "_effectRef" } : {}), {}, { injector }));
		}
	}
	skipPredicate(predicate) {
		this._skipPredicateFn = predicate;
		return this;
	}
	withWrap(shouldWrap = true) {
		this._wrap = shouldWrap;
		return this;
	}
	withVerticalOrientation(enabled = true) {
		this._vertical = enabled;
		return this;
	}
	withHorizontalOrientation(direction) {
		this._horizontal = direction;
		return this;
	}
	withAllowedModifierKeys(keys) {
		this._allowedModifierKeys = keys;
		return this;
	}
	withTypeAhead(debounceInterval = 200) {
		if (typeof ngDevMode === "undefined" || ngDevMode) {
			const items = this._getItemsArray();
			if (items.length > 0 && items.some((item) => typeof item.getLabel !== "function")) throw Error("ListKeyManager items in typeahead mode must implement the `getLabel` method.");
		}
		this._typeaheadSubscription.unsubscribe();
		const items = this._getItemsArray();
		this._typeahead = new Typeahead(items, {
			debounceInterval: typeof debounceInterval === "number" ? debounceInterval : void 0,
			skipPredicate: (item) => this._skipPredicateFn(item)
		});
		this._typeaheadSubscription = this._typeahead.selectedItem.subscribe((item) => {
			this.setActiveItem(item);
		});
		return this;
	}
	cancelTypeahead() {
		var _this$_typeahead;
		(_this$_typeahead = this._typeahead) === null || _this$_typeahead === void 0 || _this$_typeahead.reset();
		return this;
	}
	withHomeAndEnd(enabled = true) {
		this._homeAndEnd = enabled;
		return this;
	}
	withPageUpDown(enabled = true, delta = 10) {
		this._pageUpAndDown = {
			enabled,
			delta
		};
		return this;
	}
	setActiveItem(item) {
		const previousActiveItem = this._activeItem();
		this.updateActiveItem(item);
		if (this._activeItem() !== previousActiveItem) this.change.next(this._activeItemIndex());
	}
	onKeydown(event) {
		var _this$_typeahead3;
		const keyCode = event.keyCode;
		const isModifierAllowed = [
			"altKey",
			"ctrlKey",
			"metaKey",
			"shiftKey"
		].every((modifier) => {
			return !event[modifier] || this._allowedModifierKeys.indexOf(modifier) > -1;
		});
		switch (keyCode) {
			case 9:
				this.tabOut.next();
				return;
			case 40: if (this._vertical && isModifierAllowed) {
				this.setNextItemActive();
				break;
			} else return;
			case 38: if (this._vertical && isModifierAllowed) {
				this.setPreviousItemActive();
				break;
			} else return;
			case 39: if (this._horizontal && isModifierAllowed) {
				this._horizontal === "rtl" ? this.setPreviousItemActive() : this.setNextItemActive();
				break;
			} else return;
			case 37: if (this._horizontal && isModifierAllowed) {
				this._horizontal === "rtl" ? this.setNextItemActive() : this.setPreviousItemActive();
				break;
			} else return;
			case 36: if (this._homeAndEnd && isModifierAllowed) {
				this.setFirstItemActive();
				break;
			} else return;
			case 35: if (this._homeAndEnd && isModifierAllowed) {
				this.setLastItemActive();
				break;
			} else return;
			case 33: if (this._pageUpAndDown.enabled && isModifierAllowed) {
				const targetIndex = this._activeItemIndex() - this._pageUpAndDown.delta;
				this._setActiveItemByIndex(targetIndex > 0 ? targetIndex : 0, 1);
				break;
			} else return;
			case 34: if (this._pageUpAndDown.enabled && isModifierAllowed) {
				const targetIndex = this._activeItemIndex() + this._pageUpAndDown.delta;
				const itemsLength = this._getItemsArray().length;
				this._setActiveItemByIndex(targetIndex < itemsLength ? targetIndex : itemsLength - 1, -1);
				break;
			} else return;
			default:
				if (isModifierAllowed || hasModifierKey(event, "shiftKey")) {
					var _this$_typeahead2;
					(_this$_typeahead2 = this._typeahead) === null || _this$_typeahead2 === void 0 || _this$_typeahead2.handleKey(event);
				}
				return;
		}
		(_this$_typeahead3 = this._typeahead) === null || _this$_typeahead3 === void 0 || _this$_typeahead3.reset();
		event.preventDefault();
	}
	get activeItemIndex() {
		return this._activeItemIndex();
	}
	get activeItem() {
		return this._activeItem();
	}
	isTyping() {
		return !!this._typeahead && this._typeahead.isTyping();
	}
	setFirstItemActive() {
		this._setActiveItemByIndex(0, 1);
	}
	setLastItemActive() {
		this._setActiveItemByIndex(this._getItemsArray().length - 1, -1);
	}
	setNextItemActive() {
		this._activeItemIndex() < 0 ? this.setFirstItemActive() : this._setActiveItemByDelta(1);
	}
	setPreviousItemActive() {
		this._activeItemIndex() < 0 && this._wrap ? this.setLastItemActive() : this._setActiveItemByDelta(-1);
	}
	updateActiveItem(item) {
		var _this$_typeahead4;
		const itemArray = this._getItemsArray();
		const index = typeof item === "number" ? item : itemArray.indexOf(item);
		const activeItem = itemArray[index];
		this._activeItem.set(activeItem == null ? null : activeItem);
		this._activeItemIndex.set(index);
		(_this$_typeahead4 = this._typeahead) === null || _this$_typeahead4 === void 0 || _this$_typeahead4.setCurrentSelectedItemIndex(index);
	}
	destroy() {
		var _this$_itemChangesSub, _this$_effectRef, _this$_typeahead5;
		this._typeaheadSubscription.unsubscribe();
		(_this$_itemChangesSub = this._itemChangesSubscription) === null || _this$_itemChangesSub === void 0 || _this$_itemChangesSub.unsubscribe();
		(_this$_effectRef = this._effectRef) === null || _this$_effectRef === void 0 || _this$_effectRef.destroy();
		(_this$_typeahead5 = this._typeahead) === null || _this$_typeahead5 === void 0 || _this$_typeahead5.destroy();
		this.tabOut.complete();
		this.change.complete();
	}
	_setActiveItemByDelta(delta) {
		this._wrap ? this._setActiveInWrapMode(delta) : this._setActiveInDefaultMode(delta);
	}
	_setActiveInWrapMode(delta) {
		const items = this._getItemsArray();
		for (let i = 1; i <= items.length; i++) {
			const index = (this._activeItemIndex() + delta * i + items.length) % items.length;
			const item = items[index];
			if (!this._skipPredicateFn(item)) {
				this.setActiveItem(index);
				return;
			}
		}
	}
	_setActiveInDefaultMode(delta) {
		this._setActiveItemByIndex(this._activeItemIndex() + delta, delta);
	}
	_setActiveItemByIndex(index, fallbackDelta) {
		const items = this._getItemsArray();
		if (!items[index]) return;
		while (this._skipPredicateFn(items[index])) {
			index += fallbackDelta;
			if (!items[index]) return;
		}
		this.setActiveItem(index);
	}
	_getItemsArray() {
		if (isSignal(this._items)) return this._items();
		return this._items instanceof QueryList ? this._items.toArray() : this._items;
	}
	_itemsChanged(newItems) {
		var _this$_typeahead6;
		(_this$_typeahead6 = this._typeahead) === null || _this$_typeahead6 === void 0 || _this$_typeahead6.setItems(newItems);
		const activeItem = this._activeItem();
		if (activeItem) {
			const newIndex = newItems.indexOf(activeItem);
			if (newIndex > -1 && newIndex !== this._activeItemIndex()) {
				var _this$_typeahead7;
				this._activeItemIndex.set(newIndex);
				(_this$_typeahead7 = this._typeahead) === null || _this$_typeahead7 === void 0 || _this$_typeahead7.setCurrentSelectedItemIndex(newIndex);
			}
		}
	}
};
// node_modules/@angular/cdk/fesm2022/_selection-model-chunk.mjs
var SelectionModel = class {
	get selected() {
		if (!this._selected) this._selected = Array.from(this._selection.values());
		return this._selected;
	}
	constructor(_multiple = false, initiallySelectedValues, _emitChanges = true, compareWith) {
		_defineProperty(this, "_multiple", void 0);
		_defineProperty(this, "_emitChanges", void 0);
		_defineProperty(this, "compareWith", void 0);
		_defineProperty(this, "_selection", /* @__PURE__ */ new Set());
		_defineProperty(this, "_deselectedToEmit", []);
		_defineProperty(this, "_selectedToEmit", []);
		_defineProperty(this, "_selected", null);
		_defineProperty(this, "changed", new Subject());
		_defineProperty(this, "bulk", {
			select: (values) => this._select(values),
			deselect: (values) => this._deselect(values),
			setSelection: (values) => this._setSelection(values)
		});
		this._multiple = _multiple;
		this._emitChanges = _emitChanges;
		this.compareWith = compareWith;
		if (initiallySelectedValues && initiallySelectedValues.length) {
			if (_multiple) initiallySelectedValues.forEach((value) => this._markSelected(value));
			else this._markSelected(initiallySelectedValues[0]);
			this._selectedToEmit.length = 0;
		}
	}
	select(...values) {
		return this._select(values);
	}
	deselect(...values) {
		return this._deselect(values);
	}
	setSelection(...values) {
		return this._setSelection(values);
	}
	toggle(value) {
		return this.isSelected(value) ? this.deselect(value) : this.select(value);
	}
	clear(flushEvent = true) {
		this._unmarkAll();
		const changed = this._hasQueuedChanges();
		if (flushEvent) this._emitChangeEvent();
		return changed;
	}
	isSelected(value) {
		return this._selection.has(this._getConcreteValue(value));
	}
	isEmpty() {
		return this._selection.size === 0;
	}
	hasValue() {
		return !this.isEmpty();
	}
	sort(predicate) {
		if (this._multiple && this.selected) this._selected.sort(predicate);
	}
	isMultipleSelection() {
		return this._multiple;
	}
	_select(values) {
		this._verifyValueAssignment(values);
		values.forEach((value) => this._markSelected(value));
		const changed = this._hasQueuedChanges();
		this._emitChangeEvent();
		return changed;
	}
	_deselect(values) {
		this._verifyValueAssignment(values);
		values.forEach((value) => this._unmarkSelected(value));
		const changed = this._hasQueuedChanges();
		this._emitChangeEvent();
		return changed;
	}
	_setSelection(values) {
		this._verifyValueAssignment(values);
		const oldValues = this.selected;
		const newSelectedSet = new Set(values.map((value) => this._getConcreteValue(value)));
		values.forEach((value) => this._markSelected(value));
		oldValues.filter((value) => !newSelectedSet.has(this._getConcreteValue(value, newSelectedSet))).forEach((value) => this._unmarkSelected(value));
		const changed = this._hasQueuedChanges();
		this._emitChangeEvent();
		return changed;
	}
	_emitChangeEvent() {
		this._selected = null;
		if (this._selectedToEmit.length || this._deselectedToEmit.length) {
			this.changed.next({
				source: this,
				added: this._selectedToEmit,
				removed: this._deselectedToEmit
			});
			this._deselectedToEmit = [];
			this._selectedToEmit = [];
		}
	}
	_markSelected(value) {
		value = this._getConcreteValue(value);
		if (!this.isSelected(value)) {
			if (!this._multiple) this._unmarkAll();
			if (!this.isSelected(value)) this._selection.add(value);
			if (this._emitChanges) this._selectedToEmit.push(value);
		}
	}
	_unmarkSelected(value) {
		value = this._getConcreteValue(value);
		if (this.isSelected(value)) {
			this._selection.delete(value);
			if (this._emitChanges) this._deselectedToEmit.push(value);
		}
	}
	_unmarkAll() {
		if (!this.isEmpty()) this._selection.forEach((value) => this._unmarkSelected(value));
	}
	_verifyValueAssignment(values) {
		if (values.length > 1 && !this._multiple && (typeof ngDevMode === "undefined" || ngDevMode)) throw getMultipleValuesInSingleSelectionError();
	}
	_hasQueuedChanges() {
		return !!(this._deselectedToEmit.length || this._selectedToEmit.length);
	}
	_getConcreteValue(inputValue, selection) {
		if (!this.compareWith) return inputValue;
		else {
			var _selection;
			selection = (_selection = selection) !== null && _selection !== void 0 ? _selection : this._selection;
			for (let selectedValue of selection) if (this.compareWith(inputValue, selectedValue)) return selectedValue;
			return inputValue;
		}
	}
};
function getMultipleValuesInSingleSelectionError() {
	return Error("Cannot pass multiple values into SelectionModel with single-value mode.");
}
export { ListKeyManager as n, SelectionModel as t };
