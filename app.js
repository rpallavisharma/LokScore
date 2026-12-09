"use strict";

// These profiles and their baseline scores are illustrative, not real people or ratings.
const profiles = [
  { id: "n1", name: "Aarav Mehta", role: "Prime Minister", location: "India", state: "", level: "National", score: 4.2, tone: "" },
  { id: "n2", name: "Meera Rao", role: "Union Minister", location: "India", state: "", level: "National", score: 3.9, tone: "terracotta" },
  { id: "s1", name: "Kavita Deshmukh", role: "Chief Minister", location: "Maharashtra", state: "Maharashtra", level: "State", score: 4.4, tone: "blue" },
  { id: "s2", name: "Rohan Iyer", role: "State Minister", location: "Tamil Nadu", state: "Tamil Nadu", level: "State", score: 3.8, tone: "" },
  { id: "d1", name: "Nisha Verma", role: "District Council Chairperson", location: "Jaipur, Rajasthan", state: "Rajasthan", level: "District", score: 4.1, tone: "terracotta" },
  { id: "d2", name: "Kabir Sen", role: "District Council Chairperson", location: "Nadia, West Bengal", state: "West Bengal", level: "District", score: 3.7, tone: "blue" },
  { id: "l1", name: "Ananya Patil", role: "Municipal Chairperson", location: "Pune, Maharashtra", state: "Maharashtra", level: "Local", score: 4.3, tone: "" },
  { id: "l2", name: "Dev Kumar", role: "Gram Panchayat Sarpanch", location: "Mysuru, Karnataka", state: "Karnataka", level: "Local", score: 4.0, tone: "terracotta" },
  { id: "l3", name: "Priya Singh", role: "Gram Panchayat Pradhan", location: "Lucknow, Uttar Pradesh", state: "Uttar Pradesh", level: "Local", score: 4.5, tone: "blue" }
];
const states = ["Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"];
const categories = ["Accessibility", "Delivery", "Transparency", "Integrity"];
const storageKey = "lokscore-ratings-v1";
const elements = Object.fromEntries(["search", "level", "state", "sort", "profiles", "results-count", "empty", "reset", "rating-dialog", "rating-form", "rating-fields", "dialog-profile", "close-dialog", "form-error", "announcement"].map(id => [id, document.getElementById(id)]));
let ratings = {};
let storageAvailable = true;
let activeId = null;

try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
  if (saved && typeof saved === "object" && !Array.isArray(saved)) ratings = saved;
} catch (error) {
  storageAvailable = false;
  document.querySelector(".notice p").textContent = "Browser storage is unavailable or contains invalid data. You can explore examples, but ratings cannot be saved.";
}

for (const state of states) {
  const option = document.createElement("option");
  option.value = state;
  option.textContent = state;
  elements.state.append(option);
}

function validRating(rating) {
  return rating && categories.every(category => Number.isInteger(rating[category]) && rating[category] >= 1 && rating[category] <= 5);
}

function render() {
  const query = elements.search.value.trim().toLocaleLowerCase();
  const filtered = profiles.filter(profile =>
    (!query || `${profile.name} ${profile.role} ${profile.location}`.toLocaleLowerCase().includes(query)) &&
    (!elements.level.value || profile.level === elements.level.value) &&
    (!elements.state.value || profile.state === elements.state.value)
  );
  if (elements.sort.value === "score") filtered.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  if (elements.sort.value === "name") filtered.sort((a, b) => a.name.localeCompare(b.name));
  elements["results-count"].textContent = `Showing ${filtered.length} example ${filtered.length === 1 ? "profile" : "profiles"}`;
  elements.empty.hidden = filtered.length !== 0;
  elements.profiles.replaceChildren();
  for (const profile of filtered) {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.profileId = profile.id;
    const initials = profile.name.split(" ").map(part => part[0]).join("");
    card.innerHTML = `<div class="card-top"><div class="avatar ${profile.tone}" aria-hidden="true">${initials}</div><span class="level-pill">${profile.level}</span></div>
      <h3>${profile.name}</h3><p class="role">${profile.role}</p><p class="location">⌖ &nbsp;${profile.location}</p>
      <div class="card-divider"></div><div class="card-score"><span class="score-star" aria-hidden="true">★</span><span class="score-number">${profile.score.toFixed(1)}<small> / 5</small></span><span class="score-caption">Illustrative<br>example score</span><button class="rate-button" type="button">${validRating(ratings[profile.id]) ? "Edit rating" : "Rate leader"} ↗</button></div>
      ${validRating(ratings[profile.id]) ? '<p class="rated-label">✓ Your rating is saved on this browser</p>' : ""}`;
    card.querySelector("button").addEventListener("click", () => openRating(profile));
    elements.profiles.append(card);
  }
}

function openRating(profile) {
  activeId = profile.id;
  elements["dialog-profile"].textContent = `${profile.name} · ${profile.role}`;
  elements["form-error"].textContent = "";
  elements["rating-fields"].replaceChildren();
  for (const category of categories) {
    const field = document.createElement("fieldset");
    field.className = "rating-row";
    const legend = document.createElement("legend");
    legend.textContent = category;
    field.append(legend);
    const options = document.createElement("div");
    options.className = "rating-options";
    for (let value = 1; value <= 5; value++) {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = category;
      input.value = value;
      input.required = true;
      input.checked = validRating(ratings[profile.id]) && ratings[profile.id][category] === value;
      input.setAttribute("aria-label", `${category}: ${value} out of 5`);
      const number = document.createElement("span");
      number.textContent = value;
      label.append(input, number);
      options.append(label);
    }
    field.append(options);
    elements["rating-fields"].append(field);
  }
  elements["rating-dialog"].showModal();
}

elements["rating-form"].addEventListener("submit", event => {
  event.preventDefault();
  if (!storageAvailable) {
    elements["form-error"].textContent = "Your rating could not be saved because browser storage is unavailable.";
    return;
  }
  const form = new FormData(event.currentTarget);
  const rating = Object.fromEntries(categories.map(category => [category, Number(form.get(category))]));
  if (!validRating(rating) || !profiles.some(profile => profile.id === activeId)) {
    elements["form-error"].textContent = "Please select a score from 1 to 5 for every category.";
    return;
  }
  const updated = { ...ratings, [activeId]: rating };
  try {
    localStorage.setItem(storageKey, JSON.stringify(updated));
  } catch (error) {
    elements["form-error"].textContent = "Your rating could not be saved. Check your browser's storage settings and try again.";
    return;
  }
  ratings = updated;
  elements["rating-dialog"].close();
  render();
  document.querySelector(`[data-profile-id="${activeId}"] .rate-button`)?.focus();
  elements.announcement.textContent = "Your rating was saved in this browser. Example scores do not change.";
});
elements["close-dialog"].addEventListener("click", () => elements["rating-dialog"].close());
for (const id of ["search", "level", "state", "sort"]) elements[id].addEventListener(id === "search" ? "input" : "change", render);
elements.reset.addEventListener("click", () => {
  for (const id of ["search", "level", "state", "sort"]) elements[id].value = id === "sort" ? "featured" : "";
  render();
});
render();
