// Global variables
let allTransactions = [];
let filteredTransactions = [];
let charts = {};
let currentTheme = 'dark';

// Load data on page load
document.addEventListener('DOMContentLoaded', async () => {
    await loadData();
    initializeNavigation();
    initializeDateFilter();
    initializeTheme();
    renderAllDashboards();
});

// Theme Management
function initializeTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    setTheme(savedTheme);
}

function toggleTheme() {
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
}

function setTheme(theme) {
    currentTheme = theme;
    document.body.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    
    // Update theme toggle text
    const themeLabel = document.querySelector('.theme-toggle-label span');
    const themeIcon = document.querySelector('.theme-toggle-label i');
    if (theme === 'light') {
        themeLabel.textContent = 'Light Mode';
        themeIcon.className = 'fas fa-sun';
    } else {
        themeLabel.textContent = 'Dark Mode';
        themeIcon.className = 'fas fa-moon';
    }
    
    // Re-render all charts with new theme colors
    if (allTransactions.length > 0) {
        renderAllDashboards();
    }
}

function getThemeColors() {
    const isDark = currentTheme === 'dark';
    return {
        text: isDark ? '#ffffff' : '#1a1a1a',
        textSecondary: isDark ? '#a0a0a0' : '#6c757d',
        grid: isDark ? '#2a2a2a' : '#dee2e6',
        background: isDark ? '#111111' : '#ffffff',
        primary: isDark ? '#ffffff' : '#1a1a1a',
        success: isDark ? '#4ade80' : '#22c55e',
        info: isDark ? '#60a5fa' : '#3b82f6',
        warning: isDark ? '#fbbf24' : '#f59e0b',
        danger: isDark ? '#f87171' : '#ef4444',
        purple: isDark ? '#a78bfa' : '#8b5cf6'
    };
}

// Load transaction data
async function loadData() {
    try {
        const response = await fetch('ecommerce_data.json');
        allTransactions = await response.json();
        filteredTransactions = [...allTransactions];
        console.log(`Loaded ${allTransactions.length} transactions`);
    } catch (error) {
        console.error('Error loading data:', error);
        allTransactions = [];
        filteredTransactions = [];
    }
}

// Navigation
function initializeNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const page = item.dataset.page;
            switchPage(page);
        });
    });
}

function switchPage(page) {
    // Update nav
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    document.querySelector(`[data-page="${page}"]`).classList.add('active');
    
    // Update pages
    document.querySelectorAll('.dashboard-page').forEach(p => {
        p.classList.remove('active');
    });
    document.getElementById(`${page}-page`).classList.add('active');
    
    // Update title
    const titles = {
        'sales': 'Sales Dashboard',
        'customers': 'Customer Dashboard',
        'products': 'Product Dashboard',
        'countries': 'Country Dashboard'
    };
    document.getElementById('page-title').textContent = titles[page];
}

// Date Filter
function initializeDateFilter() {
    const dates = filteredTransactions.map(t => new Date(t.date));
    const minDate = new Date(Math.min(...dates));
    const maxDate = new Date(Math.max(...dates));
    
    document.getElementById('start-date').value = minDate.toISOString().split('T')[0];
    document.getElementById('end-date').value = maxDate.toISOString().split('T')[0];
}

function applyDateFilter() {
    const startDate = new Date(document.getElementById('start-date').value);
    const endDate = new Date(document.getElementById('end-date').value);
    
    filteredTransactions = allTransactions.filter(t => {
        const date = new Date(t.date);
        return date >= startDate && date <= endDate;
    });
    
    renderAllDashboards();
}

function resetDateFilter() {
    filteredTransactions = [...allTransactions];
    initializeDateFilter();
    renderAllDashboards();
}

// Render all dashboards
function renderAllDashboards() {
    renderSalesDashboard();
    renderCustomerDashboard();
    renderProductDashboard();
    renderCountryDashboard();
}

// Sales Dashboard
function renderSalesDashboard() {
    const data = filteredTransactions;
    
    // Calculate metrics
    const totalRevenue = data.reduce((sum, t) => sum + t.revenue, 0);
    const uniqueOrders = new Set(data.map(t => t.invoice_no)).size;
    const avgOrderValue = totalRevenue / uniqueOrders;
    const uniqueCustomers = new Set(data.map(t => t.customer_id)).size;
    
    // Update KPIs
    document.getElementById('total-revenue').textContent = `$${formatNumber(totalRevenue)}`;
    document.getElementById('total-orders').textContent = formatNumber(uniqueOrders);
    document.getElementById('avg-order-value').textContent = `$${formatNumber(avgOrderValue)}`;
    document.getElementById('total-customers').textContent = formatNumber(uniqueCustomers);
    
    // Calculate changes (mock for now)
    updateKPIChange('revenue-change', 12.5);
    updateKPIChange('orders-change', 8.3);
    updateKPIChange('aov-change', 4.2);
    updateKPIChange('customers-change', 15.7);
    
    // Revenue trend with forecast
    renderRevenueTrendChart(data);
    
    // Category chart
    renderCategoryChart(data);
    
    // Weekday chart
    renderWeekdayChart(data);
    
    // Recent transactions table
    renderRecentTransactions(data);
}

function renderRevenueTrendChart(data) {
    const colors = getThemeColors();
    
    // Group by month
    const monthlyData = {};
    data.forEach(t => {
        const date = new Date(t.date);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        monthlyData[key] = (monthlyData[key] || 0) + t.revenue;
    });
    
    const sortedMonths = Object.keys(monthlyData).sort();
    const revenues = sortedMonths.map(m => monthlyData[m]);
    
    // Simple forecast (3 months)
    const forecast = generateForecast(revenues, 3);
    const forecastMonths = generateForecastMonths(sortedMonths, 3);
    
    const ctx = document.getElementById('revenue-trend-chart');
    if (charts.revenueTrend) charts.revenueTrend.destroy();
    
    charts.revenueTrend = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [...sortedMonths, ...forecastMonths],
            datasets: [{
                label: 'Actual Revenue',
                data: [...revenues, ...Array(3).fill(null)],
                borderColor: colors.primary,
                backgroundColor: currentTheme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(26, 26, 26, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointHoverRadius: 6
            }, {
                label: 'Forecast',
                data: [...Array(revenues.length).fill(null), revenues[revenues.length - 1], ...forecast],
                borderColor: colors.success,
                backgroundColor: currentTheme === 'dark' ? 'rgba(74, 222, 128, 0.1)' : 'rgba(34, 197, 94, 0.1)',
                borderWidth: 3,
                borderDash: [8, 4],
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { 
                        color: colors.text,
                        font: { size: 13, weight: '600' },
                        padding: 15
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { 
                        color: colors.textSecondary,
                        callback: value => '$' + formatNumber(value),
                        font: { size: 12 }
                    },
                    grid: { color: colors.grid }
                },
                x: {
                    ticks: { 
                        color: colors.textSecondary,
                        font: { size: 12 }
                    },
                    grid: { color: colors.grid }
                }
            }
        }
    });
}

function renderCategoryChart(data) {
    const categoryData = {};
    data.forEach(t => {
        categoryData[t.category] = (categoryData[t.category] || 0) + t.revenue;
    });
    
    const ctx = document.getElementById('category-chart');
    if (charts.category) charts.category.destroy();
    
    charts.category = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(categoryData),
            datasets: [{
                data: Object.values(categoryData),
                backgroundColor: [
                    '#fff', '#4ade80', '#60a5fa', '#f87171', '#fbbf24', '#a78bfa'
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#fff', padding: 15 }
                }
            }
        }
    });
}

function renderWeekdayChart(data) {
    const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const weekdayData = Array(7).fill(0);
    
    data.forEach(t => {
        const day = new Date(t.date).getDay();
        weekdayData[day]++;
    });
    
    const ctx = document.getElementById('weekday-chart');
    if (charts.weekday) charts.weekday.destroy();
    
    charts.weekday = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: weekdays,
            datasets: [{
                label: 'Orders',
                data: weekdayData,
                backgroundColor: '#fff',
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { color: '#999' },
                    grid: { color: '#222' }
                },
                x: {
                    ticks: { color: '#999' },
                    grid: { display: false }
                }
            }
        }
    });
}

function renderRecentTransactions(data) {
    const recent = data.slice(-20).reverse();
    const tbody = document.querySelector('#recent-transactions tbody');
    tbody.innerHTML = recent.map(t => `
        <tr>
            <td>${t.invoice_no}</td>
            <td>${t.date}</td>
            <td>${t.customer_id}</td>
            <td>${t.country}</td>
            <td>${t.product_name}</td>
            <td>${t.quantity}</td>
            <td>$${formatNumber(t.revenue)}</td>
        </tr>
    `).join('');
}

// Customer Dashboard
function renderCustomerDashboard() {
    const data = filteredTransactions;
    
    // Calculate customer metrics
    const customerData = {};
    data.forEach(t => {
        if (!customerData[t.customer_id]) {
            customerData[t.customer_id] = {
                revenue: 0,
                orders: new Set(),
                firstPurchase: t.date,
                lastPurchase: t.date
            };
        }
        customerData[t.customer_id].revenue += t.revenue;
        customerData[t.customer_id].orders.add(t.invoice_no);
        if (t.date < customerData[t.customer_id].firstPurchase) {
            customerData[t.customer_id].firstPurchase = t.date;
        }
        if (t.date > customerData[t.customer_id].lastPurchase) {
            customerData[t.customer_id].lastPurchase = t.date;
        }
    });
    
    const customers = Object.entries(customerData).map(([id, data]) => ({
        id,
        revenue: data.revenue,
        orders: data.orders.size,
        avgOrderValue: data.revenue / data.orders.size,
        firstPurchase: data.firstPurchase,
        lastPurchase: data.lastPurchase
    })).sort((a, b) => b.revenue - a.revenue);
    
    const totalCustomers = customers.length;
    const avgCustomerValue = customers.reduce((sum, c) => sum + c.revenue, 0) / totalCustomers;
    const avgOrders = customers.reduce((sum, c) => sum + c.orders, 0) / totalCustomers;
    
    // Update KPIs
    document.getElementById('cust-total').textContent = formatNumber(totalCustomers);
    document.getElementById('cust-avg-value').textContent = `$${formatNumber(avgCustomerValue)}`;
    document.getElementById('cust-avg-orders').textContent = avgOrders.toFixed(1);
    document.getElementById('cust-retention').textContent = '78%';
    
    // Customer acquisition chart
    renderCustomerAcquisitionChart(data);
    
    // Customer segmentation
    renderCustomerSegmentChart(customers);
    
    // Top customers table
    renderTopCustomersTable(customers);
}

function renderCustomerAcquisitionChart(data) {
    const monthlyCustomers = {};
    const seenCustomers = new Set();
    
    data.sort((a, b) => new Date(a.date) - new Date(b.date)).forEach(t => {
        const date = new Date(t.date);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        
        if (!seenCustomers.has(t.customer_id)) {
            monthlyCustomers[key] = (monthlyCustomers[key] || 0) + 1;
            seenCustomers.add(t.customer_id);
        }
    });
    
    const sortedMonths = Object.keys(monthlyCustomers).sort();
    
    const ctx = document.getElementById('customer-acquisition-chart');
    if (charts.customerAcquisition) charts.customerAcquisition.destroy();
    
    charts.customerAcquisition = new Chart(ctx, {
        type: 'line',
        data: {
            labels: sortedMonths,
            datasets: [{
                label: 'New Customers',
                data: sortedMonths.map(m => monthlyCustomers[m]),
                borderColor: '#4ade80',
                backgroundColor: 'rgba(74, 222, 128, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: '#fff' } }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { color: '#999' },
                    grid: { color: '#222' }
                },
                x: {
                    ticks: { color: '#999' },
                    grid: { color: '#222' }
                }
            }
        }
    });
}

function renderCustomerSegmentChart(customers) {
    const segments = {
        'VIP (>$10k)': customers.filter(c => c.revenue > 10000).length,
        'High Value ($5k-$10k)': customers.filter(c => c.revenue >= 5000 && c.revenue <= 10000).length,
        'Medium ($1k-$5k)': customers.filter(c => c.revenue >= 1000 && c.revenue < 5000).length,
        'Low (<$1k)': customers.filter(c => c.revenue < 1000).length
    };
    
    const ctx = document.getElementById('customer-segment-chart');
    if (charts.customerSegment) charts.customerSegment.destroy();
    
    charts.customerSegment = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: Object.keys(segments),
            datasets: [{
                data: Object.values(segments),
                backgroundColor: ['#fff', '#4ade80', '#60a5fa', '#fbbf24'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#fff', padding: 15 }
                }
            }
        }
    });
}

function renderTopCustomersTable(customers) {
    const tbody = document.querySelector('#top-customers tbody');
    tbody.innerHTML = customers.slice(0, 20).map((c, i) => `
        <tr>
            <td>${i + 1}</td>
            <td>${c.id}</td>
            <td>$${formatNumber(c.revenue)}</td>
            <td>${c.orders}</td>
            <td>$${formatNumber(c.avgOrderValue)}</td>
            <td>${c.firstPurchase}</td>
            <td>${c.lastPurchase}</td>
        </tr>
    `).join('');
}

// Product Dashboard
function renderProductDashboard() {
    const data = filteredTransactions;
    
    // Calculate product metrics
    const productData = {};
    data.forEach(t => {
        const key = t.product_id;
        if (!productData[key]) {
            productData[key] = {
                name: t.product_name,
                category: t.category,
                revenue: 0,
                quantity: 0,
                orders: new Set()
            };
        }
        productData[key].revenue += t.revenue;
        productData[key].quantity += t.quantity;
        productData[key].orders.add(t.invoice_no);
    });
    
    const products = Object.entries(productData).map(([id, data]) => ({
        id,
        name: data.name,
        category: data.category,
        revenue: data.revenue,
        quantity: data.quantity,
        avgPrice: data.revenue / data.quantity,
        orders: data.orders.size
    })).sort((a, b) => b.revenue - a.revenue);
    
    const categoryRevenue = {};
    products.forEach(p => {
        categoryRevenue[p.category] = (categoryRevenue[p.category] || 0) + p.revenue;
    });
    const bestCategory = Object.entries(categoryRevenue).sort((a, b) => b[1] - a[1])[0][0];
    
    // Update KPIs
    document.getElementById('prod-total').textContent = formatNumber(products.length);
    document.getElementById('prod-avg-revenue').textContent = `$${formatNumber(products.reduce((s, p) => s + p.revenue, 0) / products.length)}`;
    document.getElementById('prod-best-category').textContent = bestCategory;
    document.getElementById('prod-total-units').textContent = formatNumber(products.reduce((s, p) => s + p.quantity, 0));
    
    // Top products chart
    renderTopProductsChart(products);
    
    // Product matrix
    renderProductMatrixChart(products);
    
    // Category distribution
    renderCategoryDistributionChart(products);
    
    // Product details table
    renderProductDetailsTable(products);
}

function renderTopProductsChart(products) {
    const top10 = products.slice(0, 10);
    
    const ctx = document.getElementById('top-products-chart');
    if (charts.topProducts) charts.topProducts.destroy();
    
    charts.topProducts = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: top10.map(p => p.name.substring(0, 30)),
            datasets: [{
                label: 'Revenue',
                data: top10.map(p => p.revenue),
                backgroundColor: '#fff',
                borderRadius: 6
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: { 
                        color: '#999',
                        callback: value => '$' + formatNumber(value)
                    },
                    grid: { color: '#222' }
                },
                y: {
                    ticks: { color: '#999' },
                    grid: { display: false }
                }
            }
        }
    });
}

function renderProductMatrixChart(products) {
    const ctx = document.getElementById('product-matrix-chart');
    if (charts.productMatrix) charts.productMatrix.destroy();
    
    charts.productMatrix = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'Products',
                data: products.map(p => ({
                    x: p.quantity,
                    y: p.revenue
                })),
                backgroundColor: '#4ade80',
                borderColor: '#fff',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: '#fff' } }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Units Sold',
                        color: '#999'
                    },
                    ticks: { color: '#999' },
                    grid: { color: '#222' }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Revenue',
                        color: '#999'
                    },
                    ticks: { 
                        color: '#999',
                        callback: value => '$' + formatNumber(value)
                    },
                    grid: { color: '#222' }
                }
            }
        }
    });
}

function renderCategoryDistributionChart(products) {
    const categoryData = {};
    products.forEach(p => {
        categoryData[p.category] = (categoryData[p.category] || 0) + p.revenue;
    });
    
    const ctx = document.getElementById('category-distribution-chart');
    if (charts.categoryDist) charts.categoryDist.destroy();
    
    charts.categoryDist = new Chart(ctx, {
        type: 'polarArea',
        data: {
            labels: Object.keys(categoryData),
            datasets: [{
                data: Object.values(categoryData),
                backgroundColor: [
                    'rgba(255, 255, 255, 0.7)',
                    'rgba(74, 222, 128, 0.7)',
                    'rgba(96, 165, 250, 0.7)',
                    'rgba(248, 113, 113, 0.7)',
                    'rgba(251, 191, 36, 0.7)'
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#fff', padding: 15 }
                }
            },
            scales: {
                r: {
                    ticks: { 
                        color: '#999',
                        backdropColor: 'transparent'
                    },
                    grid: { color: '#222' }
                }
            }
        }
    });
}

function renderProductDetailsTable(products) {
    const tbody = document.querySelector('#product-details tbody');
    tbody.innerHTML = products.slice(0, 20).map((p, i) => `
        <tr>
            <td>${i + 1}</td>
            <td>${p.name}</td>
            <td>${p.category}</td>
            <td>$${formatNumber(p.revenue)}</td>
            <td>${formatNumber(p.quantity)}</td>
            <td>$${formatNumber(p.avgPrice)}</td>
            <td>${p.orders}</td>
        </tr>
    `).join('');
}

// Country Dashboard
function renderCountryDashboard() {
    const data = filteredTransactions;
    
    // Calculate country metrics
    const countryData = {};
    data.forEach(t => {
        if (!countryData[t.country]) {
            countryData[t.country] = {
                revenue: 0,
                orders: new Set(),
                customers: new Set()
            };
        }
        countryData[t.country].revenue += t.revenue;
        countryData[t.country].orders.add(t.invoice_no);
        countryData[t.country].customers.add(t.customer_id);
    });
    
    const countries = Object.entries(countryData).map(([name, data]) => ({
        name,
        revenue: data.revenue,
        orders: data.orders.size,
        customers: data.customers.size,
        avgOrderValue: data.revenue / data.orders.size
    })).sort((a, b) => b.revenue - a.revenue);
    
    const totalRevenue = countries.reduce((s, c) => s + c.revenue, 0);
    const topCountry = countries[0].name;
    const ukRevenue = countries.find(c => c.name === 'United Kingdom')?.revenue || 0;
    const intlPct = ((totalRevenue - ukRevenue) / totalRevenue * 100).toFixed(1);
    
    // Update KPIs
    document.getElementById('country-total').textContent = formatNumber(countries.length);
    document.getElementById('country-top').textContent = topCountry;
    document.getElementById('country-intl-pct').textContent = `${intlPct}%`;
    document.getElementById('country-avg-revenue').textContent = `$${formatNumber(totalRevenue / countries.length)}`;
    
    // Country revenue chart
    renderCountryRevenueChart(countries);
    
    // Country share chart
    renderCountryShareChart(countries);
    
    // Country growth chart
    renderCountryGrowthChart(countries);
    
    // Country details table
    renderCountryDetailsTable(countries, totalRevenue);
}

function renderCountryRevenueChart(countries) {
    const ctx = document.getElementById('country-revenue-chart');
    if (charts.countryRevenue) charts.countryRevenue.destroy();
    
    charts.countryRevenue = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: countries.map(c => c.name),
            datasets: [{
                label: 'Revenue',
                data: countries.map(c => c.revenue),
                backgroundColor: '#fff',
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { 
                        color: '#999',
                        callback: value => '$' + formatNumber(value)
                    },
                    grid: { color: '#222' }
                },
                x: {
                    ticks: { color: '#999' },
                    grid: { display: false }
                }
            }
        }
    });
}

function renderCountryShareChart(countries) {
    const top5 = countries.slice(0, 5);
    const othersRevenue = countries.slice(5).reduce((s, c) => s + c.revenue, 0);
    
    const ctx = document.getElementById('country-share-chart');
    if (charts.countryShare) charts.countryShare.destroy();
    
    charts.countryShare = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: [...top5.map(c => c.name), 'Others'],
            datasets: [{
                data: [...top5.map(c => c.revenue), othersRevenue],
                backgroundColor: [
                    '#fff', '#4ade80', '#60a5fa', '#f87171', '#fbbf24', '#999'
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#fff', padding: 15 }
                }
            }
        }
    });
}

function renderCountryGrowthChart(countries) {
    // Mock growth rates with forecast
    const growthData = countries.map(c => ({
        country: c.name,
        current: Math.random() * 20 - 5,
        forecast: Math.random() * 25 - 2
    })).slice(0, 8);
    
    const ctx = document.getElementById('country-growth-chart');
    if (charts.countryGrowth) charts.countryGrowth.destroy();
    
    charts.countryGrowth = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: growthData.map(d => d.country),
            datasets: [{
                label: 'Current Growth',
                data: growthData.map(d => d.current),
                backgroundColor: '#fff'
            }, {
                label: 'Forecast Growth',
                data: growthData.map(d => d.forecast),
                backgroundColor: '#4ade80'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: '#fff' }
                }
            },
            scales: {
                y: {
                    ticks: { 
                        color: '#999',
                        callback: value => value + '%'
                    },
                    grid: { color: '#222' }
                },
                x: {
                    ticks: { color: '#999' },
                    grid: { display: false }
                }
            }
        }
    });
}

function renderCountryDetailsTable(countries, totalRevenue) {
    const tbody = document.querySelector('#country-details tbody');
    tbody.innerHTML = countries.map((c, i) => `
        <tr>
            <td>${i + 1}</td>
            <td>${c.name}</td>
            <td>$${formatNumber(c.revenue)}</td>
            <td>${formatNumber(c.orders)}</td>
            <td>${formatNumber(c.customers)}</td>
            <td>$${formatNumber(c.avgOrderValue)}</td>
            <td>${(c.revenue / totalRevenue * 100).toFixed(1)}%</td>
        </tr>
    `).join('');
}

// Utility functions
function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toFixed(2);
}

function updateKPIChange(elementId, change) {
    const element = document.getElementById(elementId);
    const isPositive = change >= 0;
    element.className = `kpi-change ${isPositive ? 'positive' : 'negative'}`;
    element.innerHTML = `
        <span>${isPositive ? '↑' : '↓'}</span>
        <span>${Math.abs(change).toFixed(1)}%</span> vs last period
    `;
}

function generateForecast(data, periods) {
    if (data.length < 3) return Array(periods).fill(data[data.length - 1] || 0);
    
    // Simple moving average with trend
    const window = Math.min(3, data.length);
    const recent = data.slice(-window);
    const avg = recent.reduce((s, v) => s + v, 0) / recent.length;
    
    // Calculate trend
    const trend = data.length >= 2 ? 
        (data[data.length - 1] - data[data.length - 2]) / data[data.length - 2] : 0;
    
    // Generate forecast
    const forecast = [];
    for (let i = 0; i < periods; i++) {
        const value = avg * (1 + trend * (i + 1));
        forecast.push(Math.max(0, value));
    }
    
    return forecast;
}

function generateForecastMonths(months, periods) {
    const lastMonth = months[months.length - 1];
    const [year, month] = lastMonth.split('-').map(Number);
    
    const forecast = [];
    for (let i = 1; i <= periods; i++) {
        let newMonth = month + i;
        let newYear = year;
        
        while (newMonth > 12) {
            newMonth -= 12;
            newYear++;
        }
        
        forecast.push(`${newYear}-${String(newMonth).padStart(2, '0')}`);
    }
    
    return forecast;
}
