// Wikimedia Commons file names for each guide cover image.
// Images are loaded from Wikimedia Commons, like the site's other editorial images.

import { dayIndex } from '@/lib/daily';
import { guideImagePools } from '@/lib/guide-image-pools';
import { guideImagePoolsExtra } from '@/lib/guide-image-pools-extra';

export const guideFiles: Record<string, string> = {
  "dance": "Bharata Natyam Performance DS.jpg",
  "odissi-dance": "Odissi Performance DS.jpg",
  "kuchipudi-dance": "Kuchipudi Performer DS.jpg",
  "manipuri-dance": "Bimbavati Devi Manipuri Dance 2.jpg",
  "chhau-dance": "Performance of Chhau dance of Purulia.jpg",
  "kathak-north": "Kathak Solo Performance (15).jpg",
  "yakshagana": "Yakshagana prepping.jpg",
  "mohiniyattam": "Mohiniyattam at Kerala state school kalothsavam 2019.jpg",
  "theyyam": "Theyyam of Kerala by Shagil Kannur 2024 (30).jpg",
  "puppetry-india": "Kathputli (Puppet) of Rajasthan.jpg",
  "music": "Ravi Shankar.jpg",
  "carnatic-music": "Sk Mahathi, during a Carnatic Music concert at Kakkengad, Kannur (294).jpg",
  "baul-music": "Mahim Fakir Baul Singer.jpg",
  "music-instruments": "Madras musical instruments and snake charmer's music.jpg",
  "folk-music-rajasthan": "Rajasthani folk dancers.jpg",
  "northeast-folk-music": "Assam Folk Glide.jpg",
  "hindustani-classical": "Tabla HD.jpg",
  "devotional-music": "Pannkaj Kattaria singer Pankaj Kataria.jpg",
  "weave": "Manchester of Assam- Sualkuchi.jpg",
  "manipur-weaving": "Phingaluk (Phingailuk or Philuk), a traditional Meitei basket used exclusively for Meitei wedding ceremonies — Classical Meitei basketry handicraft — statue of a Meitei lady wearing Innaphi & Phanek clothes and holding the basket 08.jpg",
  "karnataka-silk": "Silk saree on the making at Kanchipuram (7642281054).jpg",
  "bengal-kantha": "Kantha embroidery.jpg",
  "lucknow-chikankari": "Chikan embroidery, Lucknow.jpg",
  "rajasthan-block-print": "Jaipur 03-2016 10 textile printing.jpg",
  "andhra-kalamkari": "Kalamkari painting.jpg",
  "phulkari-punjab": "Embroidery on a shawl from Punjab 05.jpg",
  "pashmina-kashmir": "Handwoven-kashmir-pashmina.jpg",
  "silk-weaving-varanasi": "Crape silk fabric Banarasi work bandhani saree.jpg",
  "textile-revival": "Handloom weaving setup.jpg",
  "odisha-pattachitra": "Pattachitra Painting (17041543331).jpg",
  "folk-painting-madhubani": "Jadupatua paintings and Madhubani paintings.JPG",
  "tribal-art-bastar": "Bastar tribal with firewood.jpg",
  "craft-brass-bastar": "A Dhokra cast being made by a Dharua tribal woman.jpg",
  "northeast-bamboo-craft": "Bamboo articrafts from Assam.jpg",
  "rajasthan-blue-pottery": "Blue Pottery Jaipur Collection.jpg",
  "kerala-mural": "Kerala Mural Painting on Set Mundu.jpg",
  "warli-painting": "Warli painting.jpg",
  "gond-art": "Gond Painting of MP1.JPG",
  "bronze-casting-south": "Shiva as the Lord of Dance LACMA edit.jpg",
  "pottery-khurja": "Khurja Pottery.jpg",
  "bidri-craft": "Bidriware vases and decanter.jpg",
  "jain-art": "Ranakpur Jain temple, marble 2.jpg",
  "temple": "Sun Temple, Modhera - Sabha Mandap 01.jpg",
  "temple-south": "Bokkapuram Mariamman Temple SE Vimana Mar21 A7C 00580.jpg",
  "haveli-architecture": "Shahpura Haveli (Shekhawati).jpg",
  "wooden-architecture-kerala": "Clock Tower Padmanabhapuram Palace Mar24 A7C 10102.jpg",
  "mughal-garden": "Mughal Gardens At Achabal.jpg",
  "vernacular-architecture": "Indian village house.jpg",
  "coastal-architecture": "Fort Kochi Boilers September 2023.jpg",
  "coastal-food": "Meen curry 2.JPG",
  "kerala-food": "Kerala Sadya Feast.jpg",
  "bengal-food": "Bengali thali at a local hotel in Bidhannagar, Kolkata.jpg",
  "north-india-bread": "Tandoori Roti in clay oven.JPG",
  "fermented-foods": "Idli Dosa with sambar.jpg",
  "northeast-cuisine": "Northeast Boiled Chicken.jpg",
  "spice-trade-history": "20191205 Spice market, Old Delhi 0711 6765.jpg",
  "street-food-culture": "Delhi Chaat with saunth chutney.jpg",
  "classical-tamil-literature": "Tamil palm-leaf manuscript of Tolkāppiyam.jpg",
  "urdu-poetry": "Cut-out calligraphic specimen in nastaliq script.jpg",
  "bengali-literature": "Rabindranath Tagore.jpg",
  "oral-traditions": "A group of Rajasthan’s premier Langa and Manganiyar musicians traveled to London, England, to perform in 1983.jpg",
  "classical-literature-sanskrit": "5th to 6th century Bower manuscript, Sanskrit, early Gupta script, Kucha Xinjiang China, Leaf 4.jpg",
  "marathi-literature": "A procession Palkhi festival Hindu culture religion rites rituals sights.jpg",
  "language-diversity": "A multilingual signboard in Classical Meitei language (in traditional Meetei Mayek script) & English language, writing “Samadhi of Maharaj Narasingh”, displayed in Imphal, Kangleipak.jpg",
  "endangered-languages": "Adivasi boys at village fair.jpg",
  "sign-languages-india": "Indian Sign Language ISL, Sutton SignWriting.png",
  "tribal-languages": "Adivasi song nayka tribe wayanad.jpg",
  "festival-holi": "Lathmar Holi 2022 in Nandgaon, Uttar Pradesh (edited).jpg",
  "festival-diwali": "Diwali Diya 4.jpg",
  "festival-pongal": "A man dancing with fire at a Pongal Festival in Namakkal, Tamil Nadu, India.jpg",
  "festival-bihu": "Bihu dance.jpg",
  "festival-onam": "Kumarakom Vallamkali 17.jpg",
  "festival-durga-puja": "Kolkata Durga Puja Pandle 1.jpg",
  "festival-navratri": "Garba Navratri 02.jpg",
  "festival-eid": "Naimouza Eid gah Mosque (65043).jpg",
  "tribal-festivals": "Molgi, Nadurbar, Maharastra, India. Tribal Holi Cultural Folk festival 2023 01.jpg",
  "guru-shishya": "Pt. Shivnath Mishra.jpg",
  "artisan-communities": "Arthur William Devis - Indian Potter - B1975.4.1140 - Yale Center for British Art.jpg",
  "traditional-medicine": "Contemporary Ayurveda (156350019).jpeg",
  "water-management": "Stepwell of adalaj.jpg",
  "nomadic-communities": "Banjara Women in Telangana Jateeya Samaikyatha Vajrotsavalu (17 September 2022) 04.jpg",
  "sufi-shrines": "Night View of Ajmer Sharif Dargah.jpg",
  "yoga-tradition": "International Yoga Day celebrated at Panjab University, Chandigarh (India).jpg",
  "sikh-heritage": "Golden Temple, Amritsar 01.jpg",
  "buddhist-heritage": "Votive Stupas - Mahabodhi Temple Complex - Bodh Gaya (18).jpg",
  "museum-national-delhi": "India national museum 01.jpg",
  "museum-craft-ahmedabad": "Calico Museum of Textiles, Ahmedabad, 1952.jpg",
  "museum-folk-art": "Ganesh, folk art, Bharatiya Lok Kala Museum, Udaipur, India.jpg",
  "museum-science-bangalore": "Visvesvaraya Industrial and Technological Museum (2025) 02.jpg",
  "textile-museum-ahmedabad": "Sidi Saiyyed Mosque, Ahmedabad.jpg",
  "contemporary-art": "Sculpture installed at National Gallery of Modern Art, Delhi in May 2026.jpg",
  "indian-cinema-regional": "Elite Cinema Hall in Kolkata.jpg",
  "design-india": "Indian handicrafts stall.jpg",
  "urban-heritage": "Old Delhi street.jpg",
  "photography-india": "Nemai Ghosh Addresses - Opening Ceremony - 1st Four Ps Group Exhibition - Kolkata 2019-04-17 0616.JPG",
  "indie-music-scene": "Indian Ocean performing at Inquivesta 8.jpg",
  "digital-culture": "Smartphone use at railway station.jpg",
  "miniature-painting": "Govardhan. Jahangir Visiting the Ascetic Jadrup. ca. 1616-20, Musee Guimet, Paris.jpg",
  "kerala-kathakali": "Kathakali of Kerala at Nishagandhi dance festival 2024 (266).jpg",
  "goa-culture": "Lady of Rosary Church.jpg",
  "ladakh-culture": "Basgo Monastery, Ladakh 02.jpg",
  "andaman-culture": "Havelock Island, Mangrove tree on the beach, Andaman Islands.jpg",
  "sindhi-culture": "Ajrak.jpg",
  "coorgi-culture": "Kathiyath by Kodava Youth-26-10-2013-P M Muthanna (5).jpg",
  "bengal-terracotta": "Terracotta reliefs of Kalachand Temple, Bishnupur, Bankura 03.jpg",
  "northeast-textile-naga": "Naga shawl 4.jpg",
  "rajasthan-puppet": "Kathputli (Puppet) of Rajasthan.jpg",
  "classical-dance-manipur-sankirtana": "Sankirtan in Govindagee Temple.jpg",
  "kerala-boat-race": "Snake boat st.piusxth pic3.jpg",
  "north-east-hornbill": "Hornbill Festival, Pix by Vikramjit Kakati.jpg"
};

// The cover image rotates each day through the curated image and the extra
// pool for that story. The same day number gives the same image all day.
const coverFileForDay = (slug: string, day: number) => {
  const pool = [guideFiles[slug], ...(guideImagePools[slug] || []), ...(guideImagePoolsExtra[slug] || [])].filter(Boolean);
  if (pool.length === 0) return '';
  return pool[((day % pool.length) + pool.length) % pool.length];
};

export const guideImage = (slug: string, day: number = dayIndex()) => {
  const file = coverFileForDay(slug, day);
  return file
    ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=900`
    : '';
};

export const guideCreditPage = (slug: string, day: number = dayIndex()) => {
  const file = coverFileForDay(slug, day);
  return file
    ? `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`
    : '';
};
