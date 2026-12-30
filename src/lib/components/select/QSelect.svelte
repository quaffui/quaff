<!--
@component
Select fields let users choose one or more values from a dropdown. Typing and filtering make longer lists easier to search.
-->

<script lang="ts">
  import { onDestroy, tick, untrack } from "svelte";
  import { onFormReset } from "#internal/formReset.js";
  import QFieldMessage from "#internal/QFieldMessage.svelte";
  import { useI18n } from "#internal/i18n.svelte.js";
  import { isActivationKey, type QEvent } from "#utils";
  import QIcon from "#components/icon/QIcon.svelte";
  import QItem from "#components/list/QItem.svelte";
  import QItemSection from "#components/list/QItemSection.svelte";
  import QList from "#components/list/QList.svelte";
  import QMenu from "#components/menu/QMenu.svelte";
  import { createFilterRunner, getFilteredOptions, getInputValue } from "./filter";
  import {
    doValuesMatch,
    getDisplayValue,
    getInitialOptionIndex,
    getNextValue,
    getOptionLabel,
    getOptionValue,
    normalizeOptionIndex,
  } from "./option";
  import type { QSelectOption, QSelectProps } from "./props";

  type QSelectEvent<T extends Event> = QEvent<T, HTMLDivElement>;

  const i18n = useI18n("select");

  // #region:    --- Props
  let {
    options,
    multiple = false,
    dense = false,
    disabled = false,
    error = false,
    errorMessage = undefined,
    filled = false,
    hint = undefined,
    label = undefined,
    outlined = false,
    rounded = false,
    displayValue,
    emitValue = false,
    useInput = false,
    filterable = false,
    inputDebounce = 300,
    noOptionText: providedNoOptionText,
    onFilter,
    before,
    prepend,
    append,
    after,
    value = $bindable(),
    "aria-label": ariaLabel,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    onblur,
    onfocus,
    onkeydown,
    ...props
  }: QSelectProps = $props();
  // #endregion: --- Props

  // #region:    --- Non-reactive variables
  const id = $props.id();
  const initialValue = untrack(() => (Array.isArray(value) ? [...value] : value));
  const reset = onFormReset(() => {
    hideMenu();
    value = initialValue;
  });
  const messageId = `q-select-${id}-message`;
  const inputId = `q-select__input-${id}`;
  const listboxId = `q-select__listbox-${id}`;
  // #endregion: --- Non-reactive variables

  // #region:    --- Reactive variables
  let isFocused = $state(false);

  let menuTarget = $state<HTMLLabelElement>();
  let isMenuOpen = $state(false);
  let snippetPrependWidth = $state(0);
  let focusedOptionIndex = $state(-1);
  let isKeyboardNavigating = $state(false);
  let searchValue = $state("");
  let isSearching = $state(false);
  // #endregion: --- Reactive variables

  const filterRunner = createFilterRunner({
    onAbort: resetFocusedOption,
    onDone: focusFirstOption,
  });

  // #region:    --- Derived values
  const supportingText = $derived((error && errorMessage) || hint);
  const describedBy = $derived(
    [ariaDescribedBy, supportingText ? messageId : undefined].filter(Boolean).join(" ") || undefined
  );
  const noOptionText = $derived(providedNoOptionText ?? i18n.labels.noOptionText);
  const currentDisplayValue = $derived(getDisplayValue(value, options, multiple, displayValue));

  const hasDisplayValue = $derived(currentDisplayValue !== "" && currentDisplayValue !== undefined);
  const isActive = $derived(hasDisplayValue || isFocused || isMenuOpen);

  const visibleOptions = $derived(
    getFilteredOptions(options, searchValue, useInput, filterable, !!onFilter)
  );
  const inputValue = $derived(
    getInputValue(currentDisplayValue, searchValue, useInput, isSearching)
  );

  const selectedOptionValues = $derived.by(() => {
    if (!multiple || !Array.isArray(value)) {
      return null;
    }

    return new Set(value.map(getOptionValue).filter((optionValue) => !Number.isNaN(optionValue)));
  });
  const isOptionSelectedByIndex = $derived(visibleOptions.map(isSelected));
  const activeOptionId = $derived(
    isMenuOpen && focusedOptionIndex >= 0 ? getOptionId(focusedOptionIndex) : undefined
  );
  // #endregion: --- Derived values

  // #region:    --- Effects
  $effect(() => {
    if (disabled) {
      isMenuOpen = false;
    }
  });

  $effect(() => {
    if (!isMenuOpen) {
      focusedOptionIndex = -1;
      resetSearch();
    }
  });

  $effect(() => {
    if (focusedOptionIndex >= visibleOptions.length) {
      focusedOptionIndex = visibleOptions.length ? visibleOptions.length - 1 : -1;
    }
  });
  // #endregion: --- Effects

  onDestroy(filterRunner.clear);

  // #region:    --- Functions
  function handleMousedown() {
    if (disabled) {
      return;
    }

    isKeyboardNavigating = false;

    if (!useInput && isMenuOpen) {
      hideMenu();
      return;
    }

    void showMenu();
  }

  function handleTriggerMousedown(event: QEvent<MouseEvent, HTMLElement>) {
    if (event.target !== event.currentTarget) {
      return;
    }

    // The menu can cover the trigger before the click arrives.
    if (event.button === 0) {
      focusTriggerInput(event);
    }

    handleMousedown();
  }

  function focusTriggerInput(event: QEvent<MouseEvent, HTMLElement>) {
    if (useInput || disabled || event.defaultPrevented || event.target !== event.currentTarget) {
      return;
    }

    // Native label activation can select the read-only value in Firefox.
    event.preventDefault();
    menuTarget?.control?.focus({ preventScroll: true });
  }

  function handleFocus(e: QSelectEvent<FocusEvent>) {
    isFocused = true;
    onfocus?.(e);
  }

  function handleBlur(e: QSelectEvent<FocusEvent>) {
    isFocused = false;
    onblur?.(e);
  }

  function handleKeydown(e: QSelectEvent<KeyboardEvent>) {
    onkeydown?.(e);

    if (e.defaultPrevented || disabled) {
      return;
    }

    const isSelectKey = useInput ? e.code === "Enter" : isActivationKey(e);

    if (isSelectKey) {
      e.preventDefault();
      e.stopPropagation();

      if (isMenuOpen && focusedOptionIndex !== -1) {
        selectOption(visibleOptions[focusedOptionIndex]);
      } else if (isMenuOpen) {
        hideMenu();
      } else {
        void showMenu();
      }
    } else if (e.code === "ArrowDown" || e.code === "ArrowUp") {
      e.preventDefault();
      e.stopPropagation();
      moveFocusedOption(e.code === "ArrowDown" ? 1 : -1);
    } else if (!useInput && (e.code === "Home" || e.code === "End")) {
      e.preventDefault();
      e.stopPropagation();

      if (!isMenuOpen) {
        isMenuOpen = true;
      }

      void setFocusedOptionIndex(e.code === "Home" ? 0 : visibleOptions.length - 1);
    } else if (e.code === "Escape" && isMenuOpen) {
      e.preventDefault();
      e.stopPropagation();
      hideMenu();
    } else if (e.code === "Tab") {
      hideMenu();
    }

    if (e.defaultPrevented || !(e.ctrlKey || e.altKey || e.metaKey)) {
      isKeyboardNavigating = true;
    }
  }

  function handleInput(e: Event) {
    if (!useInput) {
      return;
    }

    searchValue = (e.currentTarget as HTMLInputElement).value;
    isSearching = true;
    isKeyboardNavigating = true;

    if (!isMenuOpen) {
      void showMenu(0);
    } else {
      void setFocusedOptionIndex(0);
    }

    filterRunner.schedule(searchValue, getExternalFilter(), inputDebounce);
  }

  async function showMenu(optionIndex = getInitialFocusedOptionIndex()) {
    isMenuOpen = true;
    await setFocusedOptionIndex(optionIndex);
  }

  function hideMenu() {
    isMenuOpen = false;
    focusedOptionIndex = -1;
  }

  function moveFocusedOption(offset: number) {
    if (!visibleOptions.length) {
      return;
    }

    if (!isMenuOpen) {
      void showMenu(getInitialFocusedOptionIndex(offset));
      return;
    }

    const baseIndex =
      focusedOptionIndex === -1 ? getInitialFocusedOptionIndex(offset) : focusedOptionIndex;

    void setFocusedOptionIndex(baseIndex + offset);
  }

  function getInitialFocusedOptionIndex(direction = 1) {
    if (!visibleOptions.length) {
      return -1;
    }

    return getInitialOptionIndex(visibleOptions, isSelected, direction);
  }

  async function setFocusedOptionIndex(optionIndex: number) {
    focusedOptionIndex = normalizeOptionIndex(optionIndex, visibleOptions.length);

    await tick();
    scrollFocusedOptionIntoView();
  }

  function resetFocusedOption() {
    focusedOptionIndex = -1;
  }

  function focusFirstOption() {
    return setFocusedOptionIndex(0);
  }

  function scrollFocusedOptionIntoView() {
    if (focusedOptionIndex === -1) {
      return;
    }

    document.getElementById(getOptionId(focusedOptionIndex))?.scrollIntoView({ block: "nearest" });
  }

  function getOptionId(optionIndex: number) {
    return `${listboxId}__option-${optionIndex}`;
  }

  function isSelected(option: QSelectOption) {
    if (multiple) {
      return selectedOptionValues?.has(getOptionValue(option)) ?? false;
    }

    return !Array.isArray(value) && doValuesMatch(value, option);
  }

  function handleOptionMousedown(evt: MouseEvent) {
    isKeyboardNavigating = false;
    evt.preventDefault();
  }

  function handleOptionMousemove(optionIndex: number) {
    isKeyboardNavigating = false;
    focusedOptionIndex = optionIndex;
  }

  function handleOptionClick(evt: MouseEvent, option: QSelectOption, optionIndex: number) {
    evt.preventDefault();
    focusedOptionIndex = optionIndex;
    selectOption(option);
  }

  function selectOption(option: QSelectOption) {
    value = getNextValue(value, option, multiple, emitValue);

    if (multiple) {
      resetSearch();
      return;
    }

    hideMenu();
  }

  function resetSearch() {
    if (!isSearching && !searchValue) {
      return;
    }

    searchValue = "";
    isSearching = false;
    filterRunner.schedule("", getExternalFilter(), inputDebounce);
  }

  function getExternalFilter() {
    return useInput ? onFilter : undefined;
  }
  // #endregion: --- Functions

  // q-field here, q-select in classes
  Q.classes("q-field", {
    bemClasses: {
      default: !outlined && !rounded && !filled,
      outlined,
      rounded,
      filled,
      "has-border": outlined || rounded,
      dense,
      active: isActive,
      focus: isFocused,
      label,
      "snippet-append": !!append,
      "snippet-prepend": !!prepend,
      disabled,
      error,
      "bottom-space": hint || (error && errorMessage),
      "use-input": useInput,
    },
    classes: [props.class, "q-select"],
  });
</script>

<div {...props} class="q-field" style:--snippet-prepend-width="{snippetPrependWidth}px" data-quaff>
  {#if before}
    <div class="q-field__snippet-before">
      {@render before()}
    </div>
  {/if}

  <div class="q-field__inner">
    <div class="q-field__control">
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (The associated input provides keyboard interaction.) -->
      <label
        bind:this={menuTarget}
        for={inputId}
        class="q-field__wrapper"
        onmousedown={handleTriggerMousedown}
        onclick={focusTriggerInput}
      >
        {#if prepend}
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Only background clicks activate the associated combobox.) -->
          <div
            class="q-field__snippet-prepend"
            bind:clientWidth={snippetPrependWidth}
            onmousedown={handleTriggerMousedown}
            onclick={focusTriggerInput}
          >
            {@render prepend()}
          </div>
        {/if}

        <input
          {@attach reset}
          id={inputId}
          class="q-field__input q-select__input"
          defaultValue={currentDisplayValue}
          value={inputValue}
          placeholder=""
          role="combobox"
          aria-autocomplete={useInput ? "list" : "none"}
          aria-controls={listboxId}
          aria-expanded={isMenuOpen}
          aria-haspopup="listbox"
          aria-label={ariaLabel ?? label}
          aria-describedby={describedBy}
          aria-invalid={ariaInvalid ?? (error || undefined)}
          aria-activedescendant={activeOptionId}
          aria-readonly={useInput ? undefined : "true"}
          onfocus={handleFocus}
          onblur={handleBlur}
          oninput={handleInput}
          onmousedown={handleMousedown}
          onkeydown={handleKeydown}
          {disabled}
          tabindex={disabled === true ? -1 : 0}
          readonly={!useInput}
        />

        <span class="q-field__label"><span class="q-field__label-text">{label}</span></span>

        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Only background clicks activate the associated combobox.) -->
        <div
          class="q-field__snippet-append"
          onmousedown={handleTriggerMousedown}
          onclick={focusTriggerInput}
        >
          {@render append?.()}

          <QIcon
            class="q-select__arrow-toggle {append ? 'q-select__arrow-toggle--has-append' : ''}"
            name={`arrow_drop_${isMenuOpen ? "up" : "down"}`}
            onmousedown={handleTriggerMousedown}
            onclick={focusTriggerInput}
          />
        </div>
      </label>

      {#if outlined || rounded}
        <!-- Keep the decorative fieldset out of the surrounding form's controls. -->
        <fieldset class="q-field__outline" form="" aria-hidden="true">
          <legend><span>{label || "\u200b"}</span></legend>
        </fieldset>
      {/if}
    </div>

    <QMenu
      bind:value={isMenuOpen}
      target={menuTarget}
      fit
      autoClose={!multiple}
      class={["q-select__menu", isKeyboardNavigating && "q-select__menu--keyboard"]}
      id={listboxId}
      role="listbox"
      aria-multiselectable={multiple ? "true" : undefined}
    >
      <QList dense preserveTabOrder>
        {#each visibleOptions as option, idx (idx)}
          <QItem
            clickable
            active={isOptionSelectedByIndex[idx]}
            activeClass="q-select__option--selected"
            class="q-select__option {focusedOptionIndex === idx ? 'q-select__option--focused' : ''}"
            id={getOptionId(idx)}
            role="option"
            tabindex={-1}
            aria-selected={isOptionSelectedByIndex[idx] ? "true" : "false"}
            onmousedown={handleOptionMousedown}
            onmousemove={() => handleOptionMousemove(idx)}
            onclick={(e) => handleOptionClick(e, option, idx)}
          >
            <QItemSection>{getOptionLabel(option, options)}</QItemSection>
          </QItem>
        {:else}
          <div class="q-select__no-option">{noOptionText}</div>
        {/each}
      </QList>
    </QMenu>

    <QFieldMessage id={messageId} message={supportingText} {error} />
  </div>

  {#if after}
    <div class="q-field__snippet-after">
      {@render after()}
    </div>
  {/if}
</div>
