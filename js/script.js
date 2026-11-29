// Find the existing date inputs, button, and gallery on the page.
const startDateInput = document.getElementById('startDate');
const endDateInput = document.getElementById('endDate');
const searchButton = document.querySelector('.filters button');
const gallery = document.getElementById('gallery');

// Require both dates while keeping the date limits from dateRange.js.
startDateInput.required = true;
endDateInput.required = true;
searchButton.type = 'button';

// Keep a small collection of facts to make each visit a little more fun.
const spaceFacts = [
  'A day on Venus is longer than its year.',
  'Neutron stars can spin around 600 times per second.',
  'The footprints left by Apollo astronauts can last for millions of years.',
  'Jupiter has at least 95 known moons.',
  'Saturn is less dense than water, so it would float in a large enough ocean.',
  'Sunlight takes about eight minutes to reach Earth.',
  'There are more stars in the universe than grains of sand on Earth.',
  'A year on Mercury lasts just 88 Earth days.',
  'The International Space Station travels around Earth at about 28,000 km/h.',
  'The largest volcano in our solar system, Olympus Mons, is on Mars.',
  'Space is not completely silent: gas and plasma can carry sound waves.',
  'One million Earths could fit inside the Sun.'
];

// Show one randomly selected fact above the gallery.
const factSection = document.createElement('section');
factSection.className = 'space-fact';
factSection.setAttribute('aria-label', 'Space fact');
factSection.innerHTML = `
  <span class="fact-label">A little cosmic perspective</span>
  <p></p>
`;
factSection.querySelector('p').textContent =
  spaceFacts[Math.floor(Math.random() * spaceFacts.length)];
gallery.parentNode.insertBefore(factSection, gallery);

// Create a live status message for loading and request errors.
const statusMessage = document.createElement('p');
statusMessage.className = 'status-message';
statusMessage.setAttribute('role', 'status');
statusMessage.setAttribute('aria-live', 'polite');
statusMessage.hidden = true;
gallery.parentNode.insertBefore(statusMessage, gallery);

// Build the image details modal once and reuse it for every gallery image.
const imageModal = document.createElement('dialog');
imageModal.className = 'image-modal';
imageModal.setAttribute('aria-labelledby', 'modal-title');
imageModal.innerHTML = `
  <div class="modal-content">
    <button class="modal-close" type="button" aria-label="Close image details">&times;</button>
    <img class="modal-image" alt="">
    <div class="modal-copy">
      <p class="modal-date"></p>
      <h2 id="modal-title"></h2>
      <p class="modal-explanation"></p>
    </div>
  </div>
`;
document.body.appendChild(imageModal);

const modalImage = imageModal.querySelector('.modal-image');
const modalDate = imageModal.querySelector('.modal-date');
const modalTitle = imageModal.querySelector('#modal-title');
const modalExplanation = imageModal.querySelector('.modal-explanation');
const modalCloseButton = imageModal.querySelector('.modal-close');

// Format NASA's YYYY-MM-DD date without shifting it to another time zone.
function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

// Open the modal with the full image and explanation from NASA.
function openImageModal(item) {
  modalImage.src = item.hdurl || item.url;
  modalImage.alt = item.title;
  modalDate.textContent = formatDate(item.date);
  modalTitle.textContent = item.title;
  modalExplanation.textContent = item.explanation;
  imageModal.showModal();
}

// Close the modal from its button or when the backdrop is clicked.
modalCloseButton.addEventListener('click', () => imageModal.close());
imageModal.addEventListener('click', (event) => {
  if (event.target === imageModal) {
    imageModal.close();
  }
});

// Create a reusable card with NASA's title and capture date.
function createCardDetails(item, card) {
  const title = document.createElement('h2');
  title.className = 'card-title';
  title.textContent = item.title;

  const date = document.createElement('time');
  date.className = 'card-date';
  date.dateTime = item.date;
  date.textContent = formatDate(item.date);

  card.append(title, date);
}

// Display image cards and clearly labeled links for video entries.
function displayGallery(items) {
  gallery.replaceChildren();

  if (items.length === 0) {
    gallery.innerHTML = `
      <div class="placeholder">
        <div class="placeholder-icon">🌌</div>
        <p>No space photos were found for that date range.</p>
      </div>
    `;
    return;
  }

  items
    .sort((first, second) => second.date.localeCompare(first.date))
    .forEach((item) => {
      const card = document.createElement('article');
      card.className = 'gallery-item';

      if (item.media_type === 'video') {
        const thumbnail = document.createElement('img');
        thumbnail.className = 'card-image';
        thumbnail.alt = item.thumbnail_url
          ? `Video thumbnail: ${item.title}`
          : 'Video from NASA Astronomy Picture of the Day';
        thumbnail.loading = 'lazy';

        if (!item.thumbnail_url) {
          thumbnail.hidden = true;
          const videoPlaceholder = document.createElement('div');
          videoPlaceholder.className = 'video-placeholder';
          videoPlaceholder.textContent = '▶ NASA video';
          card.appendChild(videoPlaceholder);
        } else {
          thumbnail.src = item.thumbnail_url;
          card.appendChild(thumbnail);
        }

        createCardDetails(item, card);

        const videoLink = document.createElement('a');
        videoLink.className = 'video-link';
        videoLink.href = item.url;
        videoLink.target = '_blank';
        videoLink.rel = 'noopener noreferrer';
        videoLink.textContent = 'Watch NASA video ↗';
        card.appendChild(videoLink);
      } else {
        const imageButton = document.createElement('button');
        imageButton.className = 'gallery-card';
        imageButton.type = 'button';
        imageButton.setAttribute('aria-label', `View details for ${item.title}`);

        const image = document.createElement('img');
        image.className = 'card-image';
        image.src = item.hdurl || item.url;
        image.alt = item.title;
        image.loading = 'lazy';

        imageButton.appendChild(image);
        createCardDetails(item, imageButton);
        imageButton.addEventListener('click', () => openImageModal(item));
        card.appendChild(imageButton);
      }

      gallery.appendChild(card);
    });
}

// Fetch the selected date range from NASA and update the gallery.
async function getSpaceImages() {
  if (!startDateInput.checkValidity()) {
    startDateInput.reportValidity();
    return;
  }

  if (!endDateInput.checkValidity()) {
    endDateInput.reportValidity();
    return;
  }

  if (startDateInput.value > endDateInput.value) {
    statusMessage.textContent = 'Please choose a start date before the end date.';
    statusMessage.classList.add('status-error');
    statusMessage.hidden = false;
    return;
  }

  statusMessage.textContent = '🔄 Loading space photos... Please wait!';
  statusMessage.classList.remove('status-error');
  statusMessage.hidden = false;
  searchButton.disabled = true;

  const apiUrl = new URL('https://api.nasa.gov/planetary/apod');
  apiUrl.search = new URLSearchParams({
    start_date: startDateInput.value,
    end_date: endDateInput.value,
    thumbs: 'true',
    api_key: 'DEMO_KEY'
  });

  try {
    const response = await fetch(apiUrl);
    const data = await response.json();

    if (!response.ok || !Array.isArray(data)) {
      throw new Error(data.error?.message || 'NASA could not return space photos right now.');
    }

    displayGallery(data);
    statusMessage.hidden = true;
  } catch (error) {
    statusMessage.textContent =
      `Unable to load space photos. ${error.message} Please try again.`;
    statusMessage.classList.add('status-error');
  } finally {
    searchButton.disabled = false;
  }
}

// Load a fresh collection when the existing button is clicked.
searchButton.addEventListener('click', getSpaceImages);

// Show the default date range as soon as the page opens.
getSpaceImages();
