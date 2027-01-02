(() => {
  // ../../r3/app/javascript/packages/validated-field/validated-field-element.ts
  var ValidatedFieldElement = class extends HTMLElement {
    input;
    inputWrapper;
    errorMessage;
    connectedCallback() {
      this.input = this.querySelector(".validated-field__input");
      this.inputWrapper = this.querySelector(".validated-field__input-wrapper");
      this.errorMessage = this.ownerDocument.getElementById(this.errorId);
      this.input?.addEventListener("input", () => this.setErrorMessage());
      this.input?.addEventListener("input", () => this.setInputIsValid(true));
      this.input?.addEventListener("invalid", (event) => this.toggleErrorMessage(event));
    }
    get errorStrings() {
      try {
        return JSON.parse(this.querySelector(".validated-field__error-strings")?.textContent || "");
      } catch {
        return {};
      }
    }
    get errorId() {
      return this.getAttribute("error-id");
    }
    get descriptorIdRefs() {
      return this.input?.getAttribute("aria-describedby")?.split(" ").filter(Boolean) || [];
    }
    get isValid() {
      return this.input?.getAttribute("aria-invalid") !== "true";
    }
    /**
     * Handles an invalid event, rendering or hiding an error message based on the input's current
     * validity.
     *
     * @param event Invalid event.
     */
    toggleErrorMessage(event) {
      event.preventDefault();
      const errorMessage = this.getNormalizedValidationMessage(this.input);
      const isValid = !errorMessage;
      this.setErrorMessage(errorMessage);
      this.focusOnError(isValid);
      this.setInputIsValid(isValid);
    }
    /**
     * Renders the given message as an error, if present. Otherwise, hides any visible error message.
     *
     * @param message Error message to show, or empty to hide.
     */
    setErrorMessage(message) {
      if (message) {
        this.getOrCreateErrorMessageElement();
        this.errorMessage.textContent = message;
        this.errorMessage.classList.remove("display-none");
      } else if (this.errorMessage) {
        this.errorMessage.textContent = "";
        this.errorMessage.classList.add("display-none");
      }
    }
    /**
     * Sets input attributes corresponding to given validity state.
     *
     * @param isValid Whether input is valid.
     */
    setInputIsValid(isValid) {
      if (isValid === this.isValid) {
        return;
      }
      this.input?.classList.toggle("usa-input--error", !isValid);
      this.input?.setAttribute("aria-invalid", String(!isValid));
      const idRefs = this.descriptorIdRefs.filter((idRef) => idRef !== this.errorId);
      if (!isValid) {
        idRefs.push(this.errorId);
      }
      this.input?.setAttribute("aria-describedby", idRefs.join(" "));
    }
    /**
     * Returns a validation message for the given input, normalized to use customized error strings.
     * An empty string is returned for a valid input.
     *
     * @param input Input element.
     *
     * @return Validation message.
     */
    getNormalizedValidationMessage(input) {
      if (!input || input.validity.valid) {
        return "";
      }
      for (const type in input.validity) {
        if (type !== "valid" && input.validity[type] && this.errorStrings[type]) {
          return this.errorStrings[type];
        }
      }
      return input.validationMessage;
    }
    /**
     * Returns an error message element. If one doesn't already exist, it is created and appended to
     * the root.
     *
     * @return Error message element.
     */
    getOrCreateErrorMessageElement() {
      if (!this.errorMessage) {
        this.errorMessage = this.ownerDocument.createElement("div");
        this.errorMessage.classList.add("usa-error-message");
        this.errorMessage.id = this.errorId;
        this.inputWrapper?.appendChild(this.errorMessage);
      }
      return this.errorMessage;
    }
    /**
     * Focus on this input if it's invalid and another error element
     * does not have focus.
     *
     * @param isValid Whether input is valid.
     */
    focusOnError(isValid) {
      if (!isValid && !document.activeElement?.classList.contains("usa-input--error")) {
        this.input?.focus();
      }
    }
  };
  if (!customElements.get("lg-validated-field")) {
    customElements.define("lg-validated-field", ValidatedFieldElement);
  }

  // after/single-field-element.ts
  var SEPARATOR = " / ";
  var SEGMENT_LENGTHS = [2, 2, 4];
  var YEAR_FIRST_DATE = /^\s*(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\s*$/;
  function parseDateSegments(value) {
    const yearFirst = YEAR_FIRST_DATE.exec(value);
    if (yearFirst) {
      const [, year, month, day] = yearFirst;
      return [month, day, year];
    }
    const segments = [];
    value.split(/\D+/).forEach((group) => {
      let digits = group;
      while (digits && segments.length < SEGMENT_LENGTHS.length) {
        const length = SEGMENT_LENGTHS[segments.length];
        segments.push(digits.slice(0, length));
        digits = digits.slice(length);
      }
    });
    return segments;
  }
  function formatDateSegments(segments, { complete = false } = {}) {
    const [month = "", day = "", year = ""] = segments;
    const pad = (segment) => complete && segment.length === 1 ? `0${segment}` : segment;
    return [pad(month), pad(day), year].filter(Boolean).join(SEPARATOR);
  }
  function isEditing({ inputType = "" }) {
    return inputType === "insertText" || inputType === "insertCompositionText" || inputType.startsWith("delete");
  }
  var SingleFieldDateElement = class extends HTMLElement {
    get memorableDate() {
      return this.querySelector("lg-memorable-date");
    }
    get singleField() {
      return this.querySelector("[data-nds-date-single]");
    }
    get singleInput() {
      return this.singleField?.querySelector("input") ?? null;
    }
    get partInputs() {
      return ["month", "day", "year"].map((part) => this.querySelector(`.memorable-date__${part}`)).filter((input) => !!input);
    }
    connectedCallback() {
      const { memorableDate, singleField, singleInput, partInputs } = this;
      if (!memorableDate || !singleField || !singleInput || partInputs.length !== 3) {
        return;
      }
      const groupLabel = this.querySelector(":scope > .usa-label");
      const hint = this.querySelector(":scope > .usa-hint");
      const error = this.querySelector(":scope > .usa-error-message");
      groupLabel?.classList.add("display-none");
      memorableDate.classList.add("display-none");
      singleField.classList.remove("display-none");
      memorableDate.after(singleField);
      if (hint) {
        singleField.after(hint);
      }
      if (error) {
        error.classList.add("display-none");
        memorableDate.append(error);
      }
      partInputs.forEach((input) => {
        input.readOnly = true;
        input.tabIndex = -1;
      });
      singleInput.value = formatDateSegments(
        partInputs.map((input) => input.value),
        { complete: true }
      );
      customElements.whenDefined("lg-memorable-date").then(() => this.updateValidity());
      singleInput.addEventListener("input", (event) => this.handleInput(event));
      singleInput.addEventListener("blur", () => this.handleBlur());
    }
    /**
     * Copies what the user entered to the three fields. While the user types or deletes, the text in
     * the single field is left alone: rewriting it can make a screen reader repeat characters or
     * move the cursor. Text that arrives at once (autofill, paste) is formatted right away.
     */
    handleInput(event) {
      const { singleInput, partInputs } = this;
      if (!singleInput) {
        return;
      }
      const segments = parseDateSegments(singleInput.value);
      partInputs.forEach((input, index) => {
        input.value = segments[index] ?? "";
      });
      if (!isEditing(event)) {
        this.formatSingleInput();
      }
      this.updateValidity();
    }
    /**
     * Formats the date once the user leaves the field, e.g. "04281986" becomes "04 / 28 / 1986".
     */
    handleBlur() {
      this.formatSingleInput();
    }
    formatSingleInput() {
      const { singleInput } = this;
      if (!singleInput) {
        return;
      }
      const formatted = formatDateSegments(parseDateSegments(singleInput.value), { complete: true });
      if (formatted !== singleInput.value) {
        singleInput.value = formatted;
      }
    }
    /**
     * Revalidates the three fields with `<lg-memorable-date>` and gives the single field the first
     * message, so the browser reports it (and blocks submission) on the visible field.
     */
    updateValidity() {
      const { memorableDate, singleInput, partInputs } = this;
      if (!singleInput) {
        return;
      }
      partInputs.forEach((input) => {
        input.readOnly = false;
      });
      memorableDate?.validate?.();
      const custom = partInputs.find((input) => input.validity.customError);
      const message = (custom ?? partInputs.find((input) => !input.validity.valid))?.validationMessage ?? "";
      partInputs.forEach((input) => {
        input.readOnly = true;
      });
      singleInput.setCustomValidity(message);
    }
  };

  // after/index.ts
  var CUSTOM_INPUT_EVENT_DETAIL_FLAG = "CustomMemorableDateInputEventDetailFlag";
  var PLACEHOLDER_DATES = /* @__PURE__ */ new Set(["9999-99-99", "0000-00-00"]);
  var MemorableDateElement = class extends HTMLElement {
    /**
     * HTML input element for entering the month part of the date
     */
    get monthInput() {
      return this.querySelector(".memorable-date__month");
    }
    /**
     * HTML input element for entering the day part of the date
     */
    get dayInput() {
      return this.querySelector(".memorable-date__day");
    }
    /**
     * HTML input element for entering the year part of the date
     */
    get yearInput() {
      return this.querySelector(".memorable-date__year");
    }
    /**
     * List of HTML input elements for entering month, day and year for a date
     */
    get allInputs() {
      const month = this.monthInput;
      const day = this.dayInput;
      const year = this.yearInput;
      return [month, day, year].filter(Boolean);
    }
    /**
     * The configured minimum valid value for the date, based on "min" HTML attribute
     */
    get min() {
      return this.getDateAttribute("min");
    }
    /**
     * The configured maximum valid value for the date, based on "max" HTML attribute
     */
    get max() {
      return this.getDateAttribute("max");
    }
    /**
     * Whether literal placeholder dates (e.g. 99/99/9999, 00/00/0000) are permitted,
     * based on the "allow-placeholder-values" HTML attribute. When enabled, such
     * values bypass the real-date and range validation.
     */
    get allowPlaceholderValues() {
      return this.getAttribute("allow-placeholder-values") === "true";
    }
    connectedCallback() {
      const { allInputs } = this;
      this.validate();
      const inputListener = (event) => {
        if (event instanceof CustomEvent && event.detail?.flag === CUSTOM_INPUT_EVENT_DETAIL_FLAG) {
          return;
        }
        this.validate();
        const otherInputs = allInputs.filter((input) => input !== event.target);
        otherInputs.forEach((input) => {
          input.dispatchEvent(
            new CustomEvent("input", {
              bubbles: true,
              detail: {
                flag: CUSTOM_INPUT_EVENT_DETAIL_FLAG
              }
            })
          );
        });
      };
      this.addEventListener("input", inputListener);
      this.addEventListener("invalid", () => this.validate(), true);
    }
    validate() {
      const month = this.monthInput;
      const day = this.dayInput;
      const year = this.yearInput;
      if (!(month && day && year)) {
        return;
      }
      const allEmpty = !month.value && !day.value && !year.value;
      const anyRequired = month.required || day.required || year.required;
      if (allEmpty && !anyRequired) {
        this.setValidity("", month, day, year);
        return;
      }
      const { errorMessages, rangeErrors } = this.getErrorMessageMappings();
      const hasMissingValues = [
        ["missing_month_day_year" /* MISSING_MONTH_DAY_YEAR */, [month, day, year]],
        ["missing_month_day" /* MISSING_MONTH_DAY */, [month, day]],
        ["missing_month_year" /* MISSING_MONTH_YEAR */, [month, year]],
        ["missing_month" /* MISSING_MONTH */, [month]],
        ["missing_day_year" /* MISSING_DAY_YEAR */, [day, year]],
        ["missing_day" /* MISSING_DAY */, [day]],
        ["missing_year" /* MISSING_YEAR */, [year]]
      ].some(this.checkMissingValues(errorMessages));
      if (hasMissingValues) {
        return;
      }
      const hasInvalidValues = [
        ["invalid_month" /* INVALID_MONTH */, [month]],
        ["invalid_day" /* INVALID_DAY */, [day]],
        ["invalid_year" /* INVALID_YEAR */, [year]]
      ].some(this.checkFieldsInvalid(errorMessages));
      if (hasInvalidValues) {
        return;
      }
      const dateString = `${year.value}-${month.value.padStart(2, "0")}-${day.value.padStart(
        2,
        "0"
      )}`;
      if (this.allowPlaceholderValues && PLACEHOLDER_DATES.has(dateString)) {
        this.setValidity("", month, day, year);
        return;
      }
      let parsedDate;
      try {
        parsedDate = /* @__PURE__ */ new Date(
          `${year.value}-${month.value.padStart(2, "0")}-${day.value.padStart(2, "0")}`
        );
      } catch {
      }
      if (parsedDate?.getUTCDate() !== Number(day.value)) {
        const invalidDateMessage = errorMessages["invalid_date" /* INVALID_DATE */];
        if (invalidDateMessage) {
          this.setValidity(invalidDateMessage, month, day, year);
        }
        return;
      }
      const rangeError = this.getRangeError(errorMessages, rangeErrors, parsedDate);
      this.setValidity(rangeError || "", month, day, year);
    }
    /**
     * Check the given date against allowable date ranges and return the configured error message.
     * @param errorMessages Memorable date error message mapping
     * @param rangeErrors List of range errors for memorable date
     * @param date Date to compare against min, max, and allowable ranges
     * @returns Configured error message for range violations by the given date
     */
    getRangeError(errorMessages, rangeErrors, date) {
      const { min, max } = this;
      const outsideRangeErrorMessage = errorMessages["outside_date_range" /* OUTSIDE_DATE_RANGE */];
      const minErrorMessage = errorMessages["range_underflow" /* RANGE_UNDERFLOW */] || outsideRangeErrorMessage;
      const maxErrorMessage = errorMessages["range_overflow" /* RANGE_OVERFLOW */] || outsideRangeErrorMessage;
      if (minErrorMessage && min instanceof Date && date < min) {
        return minErrorMessage;
      }
      if (maxErrorMessage && max instanceof Date && date > max) {
        return maxErrorMessage;
      }
      return rangeErrors.find(
        ({ min: rangeMin, max: rangeMax }) => rangeMin && date < new Date(rangeMin) || rangeMax && date > new Date(rangeMax)
      )?.message;
    }
    /**
     * @param attrName Name of attribute on this element containing a parseable date
     * @returns Date Javascript object parsed from the given attribute or null if it's misssing/invalid
     */
    getDateAttribute(attrName) {
      const raw = this.getAttribute(attrName);
      if (raw === null) {
        return null;
      }
      const date = new Date(raw);
      if (Number.isNaN(date.getTime())) {
        return null;
      }
      return date;
    }
    /**
     * Set a custom error message on the given fields for use by a containing
     * ValidatedFieldElement.
     *
     * @param message Error message to display
     * @param fields Fields to which the error message applies
     */
    setValidity(message, ...fields) {
      const { allInputs } = this;
      allInputs.forEach((field) => {
        if (fields.includes(field)) {
          field.setCustomValidity(message);
        } else {
          field.setCustomValidity("");
        }
      });
    }
    /**
     * @param errs Hash for looking up error messages
     * @returns Function to show errors for missing values on a group of elements
     */
    checkMissingValues(errs) {
      return ([messageType, fields]) => {
        if (fields.every((field) => !field?.value)) {
          const message = errs[messageType];
          message && this.setValidity(message, ...fields);
          return true;
        }
        return false;
      };
    }
    /**
     * @param errs Hash for looking up error messages
     * @returns Function to show errors for invalid values on a group of elements
     */
    checkFieldsInvalid(errs) {
      return ([messageType, fields]) => {
        const message = errs[messageType];
        if (fields.every((field) => field?.validity.patternMismatch)) {
          message && this.setValidity(message, ...fields);
          return true;
        }
        return false;
      };
    }
    /**
     * @param entry Entry to check from Object.entries call
     * @returns True if the given entry is a valid mapping for memorable date errors
     */
    isValidErrorMessage(entry) {
      const [, errorMessage] = entry;
      return typeof errorMessage === "string";
    }
    /**
     * @param rawLookup Hash
     * @returns Modified hash containing only valid memorable date error key/value pairs
     */
    extractErrorMessages(rawLookup) {
      return Object.fromEntries(
        Object.entries(rawLookup).filter(this.isValidErrorMessage)
      );
    }
    /**
     * @param rawErrors Hash array
     * @returns Modified hash array containing only values with valid range error messages
     */
    extractRangeErrors(rawErrors) {
      return rawErrors.filter((value) => {
        if (!(value && typeof value === "object")) {
          return false;
        }
        if (typeof value.message !== "string") {
          return false;
        }
        const minDate = value.min === void 0 ? null : Date.parse(value.min);
        const maxDate = value.max === void 0 ? null : Date.parse(value.max);
        if (Number.isInteger(minDate) && Number.isInteger(maxDate)) {
          return minDate < maxDate;
        }
        return Number.isInteger(minDate) && maxDate === null || Number.isInteger(maxDate) && minDate === null;
      });
    }
    /**
     * Fetch and parse the error message mappings associated with this memorable date field
     * @returns Parsed error message mappings
     */
    getErrorMessageMappings() {
      const errorMessageText = this.querySelector(".memorable-date__error-strings")?.textContent || "{}";
      let parsed;
      try {
        parsed = JSON.parse(errorMessageText);
      } catch {
      }
      let errorMessages = {};
      if (parsed?.error_messages && typeof parsed?.error_messages === "object") {
        errorMessages = this.extractErrorMessages(parsed.error_messages);
      }
      let rangeErrors = [];
      if (Array.isArray(parsed?.range_errors)) {
        rangeErrors = this.extractRangeErrors(parsed.range_errors);
      }
      return {
        errorMessages,
        rangeErrors
      };
    }
  };
  if (!customElements.get("lg-memorable-date")) {
    customElements.define("lg-memorable-date", MemorableDateElement);
  }
  if (!customElements.get("lg-nds-date-field")) {
    customElements.define("lg-nds-date-field", SingleFieldDateElement);
  }
})();
