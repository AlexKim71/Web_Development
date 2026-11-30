using Lab03_CrispAndClean_MVC.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lab03_CrispAndClean_MVC.Controllers;

public class HomeController : Controller
{
    private readonly DryCleaningContext _context;

    public HomeController(DryCleaningContext context)
    {
        _context = context;
    }

    public async Task<IActionResult> Index()
    {
        var services = await _context.CleaningServices
            .OrderBy(s => s.Id)
            .ToListAsync();

        var orders = await _context.CleaningOrders
            .Include(o => o.CleaningServiceItem)
            .OrderByDescending(o => o.OrderId)
            .ToListAsync();

        ViewBag.Orders = orders;
        return View(services);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> AddService(CleaningServiceItem serviceItem)
    {
        if (!ModelState.IsValid)
        {
            var services = await _context.CleaningServices.OrderBy(s => s.Id).ToListAsync();
            ViewBag.Orders = await _context.CleaningOrders
                .Include(o => o.CleaningServiceItem)
                .OrderByDescending(o => o.OrderId)
                .ToListAsync();
            return View("Index", services);
        }

        _context.CleaningServices.Add(serviceItem);
        await _context.SaveChangesAsync();
        TempData["Message"] = $"Послугу «{serviceItem.Name}» додано до бази даних.";
        return RedirectToAction(nameof(Index));
    }

    [HttpGet]
    public async Task<IActionResult> Order(int? id)
    {
        var services = await _context.CleaningServices.OrderBy(s => s.Id).ToListAsync();
        ViewBag.Services = services;

        var model = new CleaningOrder
        {
            CleaningServiceItemId = id.HasValue && services.Any(s => s.Id == id.Value)
                ? id.Value
                : services.FirstOrDefault()?.Id ?? 0,
            Quantity = 1
        };

        return View(model);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Order(CleaningOrder order)
    {
        if (!ModelState.IsValid)
        {
            ViewBag.Services = await _context.CleaningServices.OrderBy(s => s.Id).ToListAsync();
            return View(order);
        }

        order.CreatedAt = DateTime.Now;
        order.Status = "Прийнято";
        _context.CleaningOrders.Add(order);
        await _context.SaveChangesAsync();

        TempData["Message"] = $"Дякуємо, {order.CustomerName}! Замовлення №{order.OrderId} збережено в базі даних.";
        return RedirectToAction(nameof(Index));
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> UpdateStatus(int orderId, string status)
    {
        var order = await _context.CleaningOrders.FindAsync(orderId);
        if (order != null && !string.IsNullOrWhiteSpace(status))
        {
            order.Status = status;
            await _context.SaveChangesAsync();
            TempData["Message"] = $"Статус замовлення №{order.OrderId} оновлено: «{order.Status}».";
        }
        return RedirectToAction(nameof(Index));
    }
}
