(function(){
  const ROOM_PRICES = {
    "Deluxe Room": 120,
    "Premium Suite": 180,
    "Family Room": 210,
    "Presidential Suite": 350,
    "Garden View Room": 150,
    "Business Suite": 220
  };

  function $(id){ return document.getElementById(id); }
  function readJSON(key, fallback){
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch(e){ return fallback; }
  }
  function writeJSON(key, value){ localStorage.setItem(key, JSON.stringify(value)); }
  function money(value){ return "$" + Number(value || 0).toFixed(2); }
  function getRoomPrice(room){
    const adminData = readJSON("citadelAdminData", {});
    const prices = adminData.roomPrices || {};
    return Number(prices[room] || ROOM_PRICES[room] || 120);
  }
  window.getRoomPrice = getRoomPrice;

  window.toggleMenu = function(){
    const nav = $("navMenu");
    if(nav) nav.classList.toggle("active");
  };

  window.scrollToBooking = function(){
    const booking = $("booking");
    if(booking) booking.scrollIntoView({behavior:"smooth", block:"start"});
    else location.href = "book-now.html";
  };

  window.openRoomDetail = function(type){
    location.href = "room-detail.html?room=" + encodeURIComponent(type || "deluxe");
  };

  window.selectRoom = function(roomName){
    localStorage.setItem("citadelRoom", roomName);
    location.href = "book-now.html";
  };

  window.goToPayment = function(){
    const pending = readJSON("citadelPendingBooking", null);
    location.href = pending ? "payment.html" : "book-now.html";
  };

  function buildBookingFromForm(){
    const name = ($("guestName")?.value || "").trim();
    const checkin = $("checkin")?.value || "";
    const checkout = $("checkout")?.value || "";
    const guests = $("guests")?.value || "2 Guests";
    const room = $("room")?.value || localStorage.getItem("citadelRoom") || "Deluxe Room";
    return {name, checkin, checkout, guests, room, price:getRoomPrice(room), code:"CTD" + Math.floor(10000 + Math.random()*90000), status:"pending-payment", date:new Date().toLocaleString()};
  }

  function validateBooking(booking, msg){
    if(!booking.name || !booking.checkin || !booking.checkout){
      if(msg) msg.textContent = "Please complete guest name, check-in, and check-out details.";
      return false;
    }
    if(new Date(booking.checkout) <= new Date(booking.checkin)){
      if(msg) msg.textContent = "Check-out date must be after check-in date.";
      return false;
    }
    return true;
  }

  function initBooking(){
    const form = $("bookingForm");
    if(!form || form.dataset.bound === "true") return;
    form.dataset.bound = "true";

    const roomSelect = $("room");
    const saved = localStorage.getItem("citadelRoom");
    if(roomSelect && saved) roomSelect.value = saved;

    form.addEventListener("submit", function(e){
      e.preventDefault();
      const msg = $("bookingMessage");
      const booking = buildBookingFromForm();
      if(!validateBooking(booking, msg)) return;

      writeJSON("citadelPendingBooking", booking);

      if($("summaryName")) $("summaryName").textContent = booking.name;
      if($("summaryCheckin")) $("summaryCheckin").textContent = booking.checkin;
      if($("summaryCheckout")) $("summaryCheckout").textContent = booking.checkout;
      if($("summaryGuests")) $("summaryGuests").textContent = booking.guests;
      if($("summaryRoom")) $("summaryRoom").textContent = booking.room;
      if($("availabilityBox")) {
        $("availabilityBox").classList.add("show");
        $("availabilityBox").scrollIntoView({behavior:"smooth", block:"center"});
        if(msg) msg.textContent = "Available! Please continue to payment.";
      } else {
        if(msg) msg.textContent = "Available! Redirecting to secure payment...";
        setTimeout(()=> location.href = "payment.html", 700);
      }
    });
  }

  function initContact(){
    const form = $("contactForm");
    if(!form || form.dataset.bound === "true") return;
    form.dataset.bound = "true";
    form.addEventListener("submit", function(e){
      e.preventDefault();
      if($("contactMessage")) $("contactMessage").textContent = "Thank you! Your message has been received.";
      form.reset();
    });
  }

  function initNewsletter(){
    const form = $("newsletterForm");
    if(!form || form.dataset.bound === "true") return;
    form.dataset.bound = "true";
    form.addEventListener("submit", function(e){
      e.preventDefault();
      if($("newsletterMessage")) $("newsletterMessage").textContent = "Subscribed successfully to Citadel updates.";
      form.reset();
    });
  }

  function initSimpleBookingList(){
    const box = $("bookingsList");
    if(!box || box.dataset.advanced === "true" || window.renderBookings) return;
    const bookings = readJSON("citadelBookings", []);
    if(bookings.length === 0){ box.innerHTML = "<p>No bookings yet. Create one from the Book Now page.</p>"; return; }
    box.innerHTML = `<table class="table"><tr><th>Ref</th><th>Name</th><th>Room</th><th>Dates</th><th>Guests</th><th>Status</th></tr>${bookings.map(b=>`<tr><td>${b.code || "-"}</td><td>${b.name || "Guest"}</td><td>${b.room || "-"}</td><td>${b.checkin || "-"} to ${b.checkout || "-"}</td><td>${b.guests || "-"}</td><td>${b.status || "confirmed"}</td></tr>`).join("")}</table>`;
  }

  function initOnePagePaymentBooking(){
    const form = $("paymentForm");
    if(!form || !$("bookingSummary") || !$("cardNumber") || $("paymentMethod")) return;
    if(form.dataset.bound === "true") return;
    form.dataset.bound = "true";

    const roomSelect = $("room");
    const saved = localStorage.getItem("citadelRoom");
    if(roomSelect && saved) roomSelect.value = saved;

    function updateSummary(){
      const booking = buildBookingFromForm();
      const card = ($("cardNumber")?.value || "").replace(/\D/g, "");
      if($("liveCardNumber")) $("liveCardNumber").textContent = card ? card.replace(/(.{4})/g,"$1 ").trim().padEnd(19,"•") : "•••• •••• •••• 2458";
      $("bookingSummary").innerHTML = `<h3>Booking Summary</h3><p><strong>Guest:</strong> ${booking.name || "Not entered"}</p><p><strong>Room:</strong> ${booking.room}</p><p><strong>Dates:</strong> ${booking.checkin || "-"} to ${booking.checkout || "-"}</p><p><strong>Guests:</strong> ${booking.guests}</p><p class="price"><strong>Total:</strong> ${money(booking.price)}</p>`;
    }
    window.updateSummary = updateSummary;
    ["guestName","room","checkin","checkout","guests","cardNumber"].forEach(id => $(id)?.addEventListener("input", updateSummary));
    ["room","guests"].forEach(id => $(id)?.addEventListener("change", updateSummary));

    $("cardNumber")?.addEventListener("input", function(){ this.value = this.value.replace(/\D/g,"").replace(/(.{4})/g,"$1 ").trim(); });
    $("expiry")?.addEventListener("input", function(){ this.value = this.value.replace(/\D/g,"").replace(/^(\d{2})(\d)/,"$1/$2").slice(0,5); });
    $("cvv")?.addEventListener("input", function(){ this.value = this.value.replace(/\D/g,"").slice(0,4); });

    form.addEventListener("submit", function(e){
      e.preventDefault();
      const msg = $("bookingMessage");
      const booking = buildBookingFromForm();
      if(!validateBooking(booking, msg)) return;
      booking.status = "confirmed";
      booking.payment = "Credit / Debit Card";
      const bookings = readJSON("citadelBookings", []);
      bookings.push(booking);
      writeJSON("citadelBookings", bookings);
      if(msg) msg.textContent = "Payment successful! Booking confirmed.";
      if($("successBox")) $("successBox").innerHTML = `<h3>Booking Confirmed</h3><p>Your reference number is <strong>${booking.code}</strong>.</p><a class="gold-btn" href="my-bookings.html">View My Bookings</a>`;
      form.reset();
      updateSummary();
    });
    updateSummary();
  }

  window.sendChat = function(){
    const input = $("chatInput"), win = $("chatWindow");
    if(!input || !win || !input.value.trim()) return;
    const text = input.value.trim();
    win.innerHTML += `<div class="chat-msg user">${text.replace(/[<>&]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]))}</div>`;
    input.value = "";
    const chats = readJSON("citadelChats", []);
    if(!chats.length || !chats[chats.length-1].active) chats.push({messages:[], active:true});
    chats[chats.length-1].messages.push({type:"user", text, time:new Date().toLocaleTimeString()});
    setTimeout(()=>{
      const response = "Thank you for contacting Citadel. Our team can help with rooms, transfers, spa bookings, and special offers.";
      win.innerHTML += `<div class="chat-msg bot">${response}</div>`;
      chats[chats.length-1].messages.push({type:"bot", text:response, time:new Date().toLocaleTimeString()});
      writeJSON("citadelChats", chats);
      win.scrollTop = win.scrollHeight;
    }, 400);
  };

  document.addEventListener("DOMContentLoaded", function(){
    initBooking();
    initContact();
    initNewsletter();
    initSimpleBookingList();
    initOnePagePaymentBooking();
    const chatInput = $("chatInput");
    if(chatInput && chatInput.dataset.bound !== "true"){
      chatInput.dataset.bound = "true";
      chatInput.addEventListener("keydown", e => { if(e.key === "Enter") window.sendChat(); });
    }
  });
})();
