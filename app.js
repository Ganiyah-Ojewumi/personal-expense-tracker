let form = document.getElementById("expenseForm");
let description = document.getElementById("descr");
let descrError = document.getElementById("descrError");
let amount = document.getElementById("amount");
let amountError = document.getElementById("amountError");
let category = document.getElementById("cat");
let date = document.getElementById("date");
let dateError = document.getElementById("dateError");
let tableContainer = document.getElementById("tableDiv");
let submitBtn = document.getElementById("submit");
let summary = document.getElementById("summary");
let currencySelect = document.getElementById("currencySelect");
let rateStatus = document.getElementById("rateStatus");

let listOfExpenses = [];
let editingExpense = null;
let selectedCurrency = "NGN";
let exchangeRates = { NGN: 1 };

let symbols = {
  NGN: "₦",
  USD: "$",
  GBP: "£",
  EUR: "€",
};

try {
  let savedData = JSON.parse(localStorage.getItem("expenses") || "[]");
  if (Array.isArray(savedData)) {
    listOfExpenses = savedData;
  }
} catch (error) {
  listOfExpenses = [];
}

function saveExpenses() {
  localStorage.setItem("expenses", JSON.stringify(listOfExpenses));
}

function convertCurrency(amount) {
  let rate = exchangeRates[selectedCurrency] || 1;
  let convertedCurrency = rate * Number(amount);
  let symbol = symbols[selectedCurrency];

  return (
    symbol +
    convertedCurrency.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

async function fetchExchangeRate() {
  rateStatus.textContent = "Loading live exchange rates...";
  rateStatus.style.color = "blue";
  rateStatus.style.backgroundColor = "#e8f0fe";

  try {
    let response = await fetch("https://open.er-api.com/v6/latest/NGN");
    if (!response.ok) {
      throw new Error("Failed to fetch");
    }
    let data = await response.json();
    exchangeRates = data.rates;
    rateStatus.textContent = "Live exchange rates loaded.";
    rateStatus.style.color = "green";
    rateStatus.style.backgroundColor = "#e6f7ed";
  } catch (error) {
    exchangeRates = { NGN: 1 };
    selectedCurrency = "NGN";
    currencySelect.value = "NGN";
    currencySelect.disabled = true;
    rateStatus.textContent =
      "Offline or failed to load rates. Showing base currency (NGN).";
    rateStatus.style.color = "red";
    rateStatus.style.backgroundColor = "#fce8e6";
  }

  displayExpenses();
}

currencySelect.addEventListener("change", function () {
  selectedCurrency = currencySelect.value;
  displayExpenses();
});

function resetFormState() {
  editingExpense = null;
  submitBtn.value = "ADD EXPENSE";
  submitBtn.style.backgroundColor = "rgb(2, 90, 173)";
}

function displayExpenses() {
  tableContainer.innerHTML = `
  <div class="search-filter">
    <input id="searchBar" type="text" placeholder="Search for description..." class="search-bar">
    <select id="filterCat" class="filter-bar">
      <option value="All">All</option>
      <option value="food">Food</option>
      <option value="transport">Transport</option>
      <option value="bills">Bills</option>
      <option value="entertainment">Entertainment</option>
      <option value="other">Other</option>
    </select>
  </div>

  <table>
    <thead>
      <tr class="heading-row">
        <th>DESCRIPTION</th>
        <th>AMOUNT (${selectedCurrency}) </th>
        <th>CATEGORY</th>
        <th>DATE</th>
        <th class="action">ACTION</th>
      </tr>
    </thead>
    <tbody id="tableBody"></tbody>
  </table>
  `;

  let tableBody = document.getElementById("tableBody");

  for (let i = listOfExpenses.length - 1; i >= 0; i--) {
    let currentExpense = listOfExpenses[i];

    let row = document.createElement("tr");
    row.classList.add("expense-row");
    row.dataset.amount = currentExpense.amount;

    let newDescription = document.createElement("td");
    let newAmount = document.createElement("td");
    let newCategory = document.createElement("td");
    let newDate = document.createElement("td");
    let newAction = document.createElement("td");
    newAction.classList.add("action");

    newDescription.dataset.label = "Description";
    newAmount.dataset.label = "Amount";
    newCategory.dataset.label = "Category";
    newDate.dataset.label = "Date";

    let actionButtons = document.createElement("div");
    actionButtons.classList.add("action-buttons");

    let editBtn = document.createElement("button");
    editBtn.classList.add("edit-btn");
    let deleteBtn = document.createElement("button");
    deleteBtn.classList.add("delete-btn");

    newDescription.textContent = currentExpense.description;
    newAmount.textContent = convertCurrency(currentExpense.amount);
    newCategory.textContent = currentExpense.category;
    newDate.textContent = currentExpense.date.split("-").reverse().join("-");

    editBtn.textContent = "EDIT";
    deleteBtn.textContent = "DELETE";

    actionButtons.appendChild(editBtn);
    actionButtons.appendChild(deleteBtn);
    newAction.appendChild(actionButtons);

    row.appendChild(newDescription);
    row.appendChild(newAmount);
    row.appendChild(newCategory);
    row.appendChild(newDate);
    row.appendChild(newAction);

    tableBody.appendChild(row);

    deleteBtn.addEventListener("click", function () {
      let indexToRemove = listOfExpenses.indexOf(currentExpense);
      if (indexToRemove !== -1) {
        listOfExpenses.splice(indexToRemove, 1);
        saveExpenses();
      }

      row.remove();

      if (editingExpense === currentExpense) {
        form.reset();
        resetFormState();
      }

      updateSummary();
    });

    editBtn.addEventListener("click", function () {
      description.value = currentExpense.description;
      amount.value = currentExpense.amount;
      category.value = currentExpense.category;
      date.value = currentExpense.date;

      editingExpense = currentExpense;

      submitBtn.value = "UPDATE EXPENSE";
      submitBtn.style.backgroundColor = "green";

      form.scrollIntoView({ behavior: "smooth" });
    });
  }

  let emptyRow = document.createElement("tr");
  let emptyCell = document.createElement("td");
  emptyCell.colSpan = 5;
  emptyCell.classList.add("empty-state");
  emptyRow.appendChild(emptyCell);
  tableBody.appendChild(emptyRow);

  let searchBar = document.getElementById("searchBar");
  let categoryBar = document.getElementById("filterCat");

  function filterRows() {
    let searchValue = searchBar.value.toUpperCase();
    let categoryValue = categoryBar.value;

    let rows = tableBody.querySelectorAll(".expense-row");

    rows.forEach(function (row) {
      let tds = row.getElementsByTagName("td");
      let des = tds[0].textContent;
      let cat = tds[2].textContent;

      let matchesSearch = des.toUpperCase().includes(searchValue);
      let matchesCategory = categoryValue === "All" || cat === categoryValue;

      row.style.display = matchesSearch && matchesCategory ? "" : "none";
    });

    updateSummary();
  }

  searchBar.addEventListener("keyup", filterRows);
  categoryBar.addEventListener("change", filterRows);

  function updateSummary() {
    let rows = tableBody.querySelectorAll(".expense-row");
    let visibleTotal = 0;
    let visibleCount = 0;
    let categoryTotals = {};

    rows.forEach(function (row) {
      if (row.style.display === "none") return;

      let rowAmount = Number(row.dataset.amount);
      let rowCategory = row.getElementsByTagName("td")[2].textContent;

      visibleCount++;
      visibleTotal += rowAmount;
      categoryTotals[rowCategory] =
        (categoryTotals[rowCategory] || 0) + rowAmount;
    });

    if (listOfExpenses.length === 0) {
      emptyCell.textContent = "No expenses yet";
      emptyRow.style.display = "";
    } else if (visibleCount === 0) {
      emptyCell.textContent = "No matching expenses";
      emptyRow.style.display = "";
    } else {
      emptyRow.style.display = "none";
    }

    let categoryBreakdown = "";
    for (let cat in categoryTotals) {
      categoryBreakdown += `<p class="category-breakdown"><span class="category-div"><span class="badge badge-${cat}">${cat}</span></span> <span class="category-amount">${convertCurrency(categoryTotals[cat])}</span></p>`;
    }

    let emptyBreakdownText =
      listOfExpenses.length === 0 ? "No breakdown yet" : "No matching expenses";

    summary.innerHTML = `
      <div class="total-expense">
        <p class="total-text">Total Visible Expenses</p>
        <p class="total">${convertCurrency(visibleTotal)}</p>
      </div>
      <div class="breakdown">
        <p>Breakdown by Category:</p>
        <div>
          ${categoryBreakdown || `<p>${emptyBreakdownText}</p>`}
        </div>
      </div>
    `;
  }

  updateSummary();
}

form.addEventListener("submit", function (event) {
  event.preventDefault();

  descrError.innerHTML = "";
  amountError.innerHTML = "";
  dateError.innerHTML = "";
  let isError = false;

  if (description.value == "") {
    descrError.innerHTML = "Enter a description";
    descrError.style.color = "red";
    isError = true;
  }

  if (amount.value == "") {
    amountError.innerHTML = "Enter an amount";
    amountError.style.color = "red";
    isError = true;
  } else if (amount.value <= 0) {
    amountError.innerHTML = "Amount should be greater than 0";
    amountError.style.color = "red";
    isError = true;
  }

  if (date.value == "") {
    dateError.innerHTML = "Enter a date";
    dateError.style.color = "red";
    isError = true;
  }

  if (isError) {
    return;
  }

  if (editingExpense !== null) {
    editingExpense.description = description.value;
    editingExpense.amount = amount.value;
    editingExpense.category = category.value;
    editingExpense.date = date.value;

    resetFormState();
  } else {
    let expense = {
      description: description.value,
      amount: amount.value,
      category: category.value,
      date: date.value,
    };
    listOfExpenses.push(expense);
  }

  saveExpenses();
  displayExpenses();
  form.reset();
});

displayExpenses();
fetchExchangeRate();
