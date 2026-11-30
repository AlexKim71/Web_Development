let xmlDoc = null;

const transportLabels = {
  bus: "автобус",
  train: "потяг",
  plane: "літак"
};

const statusMsg = document.getElementById("statusMsg");
const tourRows = document.getElementById("tourRows");
const statsOutput = document.getElementById("statsOutput");

function setStatus(message, isError = false) {
  statusMsg.textContent = message;
  statusMsg.className = `status-msg ${isError ? 'status-error' : 'status-success'}`;
}

function getTourData(tourNode) {
  return {
    node: tourNode,
    id: tourNode.getAttribute("id") || "",
    transport: tourNode.getAttribute("transport") || "",
    title: tourNode.querySelector("title")?.textContent.trim() || "",
    country: tourNode.querySelector("country")?.textContent.trim() || "",
    departureDate: tourNode.querySelector("departureDate")?.textContent.trim() || "",
    durationDays: parseInt(tourNode.querySelector("durationDays")?.textContent || "0", 10),
    price: parseFloat(tourNode.querySelector("price")?.textContent || "0"),
    note: tourNode.querySelector("note")?.textContent.trim() || ""
  };
}

function renderTable() {
  tourRows.replaceChildren();

  const countryFilter = document.getElementById("filterCountry").value.trim().toLowerCase();
  const maxPriceFilter = parseFloat(document.getElementById("filterMaxPrice").value);

  const tourNodes = Array.from(xmlDoc.getElementsByTagName("tour"));
  let tours = tourNodes.map(getTourData);

  // Фільтрація
  if (countryFilter) {
    tours = tours.filter(t => t.country.toLowerCase().includes(countryFilter));
  }
  if (!isNaN(maxPriceFilter) && maxPriceFilter > 0) {
    tours = tours.filter(t => t.price <= maxPriceFilter);
  }

  // Сортування за датою виїзду
  tours.sort((a, b) => a.departureDate.localeCompare(b.departureDate));

  // Обчислення статистики
  if (tours.length === 0) {
    statsOutput.textContent = "За вашим запитом туру не знайдено (вибірка порожня).";
  } else {
    const prices = tours.map(t => t.price);
    const minPrice = Math.min(...prices);
    const avgPrice = prices.reduce((sum, p) => sum + p, 0) / prices.length;
    statsOutput.textContent = `Знайдено турів: ${tours.length} | Мінімальна ціна: ${minPrice.toFixed(2)} грн | Середня ціна: ${avgPrice.toFixed(2)} грн`;
  }

  // Рендеринг таблиці
  for (const tour of tours) {
    const tr = document.createElement("tr");

    const tdId = document.createElement("td"); tdId.textContent = tour.id; tr.appendChild(tdId);
    const tdTitle = document.createElement("td"); tdTitle.textContent = tour.title; tr.appendChild(tdTitle);
    const tdCountry = document.createElement("td"); tdCountry.textContent = tour.country; tr.appendChild(tdCountry);
    const tdTransport = document.createElement("td"); tdTransport.textContent = transportLabels[tour.transport] || tour.transport; tr.appendChild(tdTransport);
    const tdDate = document.createElement("td"); tdDate.textContent = tour.departureDate; tr.appendChild(tdDate);
    const tdDuration = document.createElement("td"); tdDuration.textContent = tour.durationDays; tr.appendChild(tdDuration);
    const tdPrice = document.createElement("td"); tdPrice.textContent = tour.price.toFixed(2); tr.appendChild(tdPrice);
    const tdNote = document.createElement("td"); tdNote.textContent = tour.note; tr.appendChild(tdNote);

    const tdActions = document.createElement("td");
    
    const btnEdit = document.createElement("button");
    btnEdit.textContent = "Редагувати";
    btnEdit.addEventListener("click", () => openEditForm(tour));
    tdActions.appendChild(btnEdit);

    const btnDelete = document.createElement("button");
    btnDelete.textContent = "Видалити";
    btnDelete.className = "danger";
    btnDelete.style.marginLeft = "5px";
    btnDelete.addEventListener("click", () => deleteTour(tour.id));
    tdActions.appendChild(btnDelete);

    tr.appendChild(tdActions);
    tourRows.appendChild(tr);
  }
}

function deleteTour(id) {
  const tourNodes = xmlDoc.getElementsByTagName("tour");
  for (const tourNode of tourNodes) {
    if (tourNode.getAttribute("id") === id) {
      tourNode.parentNode.removeChild(tourNode);
      setStatus(`Тур ${id} успішно видалено.`);
      renderTable();
      return;
    }
  }
}

function openEditForm(tour) {
  document.getElementById("editCard").style.display = "block";
  document.getElementById("editTourIdTitle").textContent = tour.id;
  document.getElementById("editTourId").value = tour.id;
  document.getElementById("editTransport").value = tour.transport;
  document.getElementById("editPrice").value = tour.price.toFixed(2);
}

document.getElementById("btnCancelEdit").addEventListener("click", () => {
  document.getElementById("editCard").style.display = "none";
});

document.getElementById("editTourForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = document.getElementById("editTourId").value;
  const newTransport = document.getElementById("editTransport").value;
  const newPrice = parseFloat(document.getElementById("editPrice").value);

  if (isNaN(newPrice) || newPrice <= 0) {
    setStatus("Помилка: ціна повинна бути додатним числом!", true);
    return;
  }

  const tourNodes = xmlDoc.getElementsByTagName("tour");
  for (const tourNode of tourNodes) {
    if (tourNode.getAttribute("id") === id) {
      tourNode.setAttribute("transport", newTransport);
      tourNode.querySelector("price").textContent = newPrice.toFixed(2);
      setStatus(`Тур ${id} оновлено (транспорт: ${newTransport}, ціна: ${newPrice.toFixed(2)} грн).`);
      document.getElementById("editCard").style.display = "none";
      renderTable();
      return;
    }
  }
});

document.getElementById("addTourForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = document.getElementById("addId").value.trim();
  const title = document.getElementById("addTitle").value.trim();
  const country = document.getElementById("addCountry").value.trim();
  const transport = document.getElementById("addTransport").value;
  const date = document.getElementById("addDate").value;
  const duration = parseInt(document.getElementById("addDuration").value, 10);
  const price = parseFloat(document.getElementById("addPrice").value);
  const note = document.getElementById("addNote").value.trim();

  // Перевірка дублікату ID
  const existingIds = Array.from(xmlDoc.getElementsByTagName("tour")).map(n => n.getAttribute("id"));
  if (existingIds.includes(id)) {
    setStatus(`Помилка: тур з ID '${id}' вже існує!`, true);
    return;
  }

  // Перевірка допустимого діапазону тривалості (1-30)
  if (duration < 1 || duration > 30) {
    setStatus("Помилка: тривалість повинна бути від 1 до 30 днів!", true);
    return;
  }

  const toursContainer = xmlDoc.getElementsByTagName("tours")[0];
  const newTour = xmlDoc.createElement("tour");
  newTour.setAttribute("id", id);
  newTour.setAttribute("transport", transport);

  const fields = { title, country, departureDate: date, durationDays: duration.toString(), price: price.toFixed(2) };
  for (const [name, val] of Object.entries(fields)) {
    const elem = xmlDoc.createElement(name);
    elem.appendChild(xmlDoc.createTextNode(val));
    newTour.appendChild(elem);
  }

  if (note) {
    const noteElem = xmlDoc.createElement("note");
    noteElem.appendChild(xmlDoc.createTextNode(note));
    newTour.appendChild(noteElem);
  }

  toursContainer.appendChild(newTour);
  setStatus(`Новий тур ${id} успішно додано!`);
  document.getElementById("addTourForm").reset();
  renderTable();
});

document.getElementById("btnIncreasePrice").addEventListener("click", () => {
  const percent = parseFloat(document.getElementById("increasePercent").value);
  if (isNaN(percent) || percent <= 0) {
    setStatus("Помилка: введіть коректний відсоток подорожчання!", true);
    return;
  }

  const priceNodes = xmlDoc.getElementsByTagName("price");
  for (const priceNode of priceNodes) {
    const currentPrice = parseFloat(priceNode.textContent);
    const newPrice = currentPrice * (1 + percent / 100);
    priceNode.textContent = newPrice.toFixed(2);
  }

  setStatus(`Ціни всіх турів успішно збільшено на ${percent}%!`);
  renderTable();
});

document.getElementById("btnExport").addEventListener("click", () => {
  const text = new XMLSerializer().serializeToString(xmlDoc);
  const blob = new Blob([text], { type: "application/xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "result.xml";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus("Файл result.xml експортовано!");
});

document.getElementById("btnFilter").addEventListener("click", renderTable);
document.getElementById("btnResetFilter").addEventListener("click", () => {
  document.getElementById("filterCountry").value = "";
  document.getElementById("filterMaxPrice").value = "";
  renderTable();
});

async function main() {
  try {
    xmlDoc = await loadXMLDoc("data.xml");
    if (xmlDoc.documentElement.tagName !== "travelAgency") {
      throw new Error("Очікується кореневий елемент <travelAgency>.");
    }
    setStatus("XML-документ успішно завантажено.");
    renderTable();
  } catch (error) {
    setStatus(error.message, true);
  }
}

main();
