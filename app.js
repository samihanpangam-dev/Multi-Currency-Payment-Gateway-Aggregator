const numberInput = document.getElementById("number");
const selectCurrency = document.getElementById("fromCurrency");


const currencyFormatter = (amount, currency) =>
    new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);

function showError(message) {
    formError.textContent = message;
    formError.classList.add("visible");
}

function clearQuote() {
    recipientAmount.value = "";
    quoteDetails.textContent = "A transparent estimate, with the provider fee shown upfront.";
    quoteSummary.classList.remove("has-quote");
    formError.textContent = "";
    formError.classList.remove("visible");
}


function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
    }).format(date);
}


async function loadInitial() {
  const response = await fetch('./sample-data.json');

  if (!response.ok) {
    throw new Error(`HTTP error! Status: ${response.status}`);
  }
  const data = await response.json();
  Object.keys(data.fxRates).forEach((curency) => selectCurrency.add(new Option(curency, curency)))

}

function initialize() {
  loadInitial();
}

function convertCurrency(amount, from, to) {

}

function authorizePayment(checkoutData) {

}

function getTransactions() {

}





document.getElementById("swap-currencies").addEventListener("click", () => {
    const from = fromCurrencySelect.value;
    fromCurrencySelect.value = toCurrencySelect.value;
    toCurrencySelect.value = from;
    clearQuote();
});

document.getElementById("today-label").textContent = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
}).format(new Date());

loadInitial();
