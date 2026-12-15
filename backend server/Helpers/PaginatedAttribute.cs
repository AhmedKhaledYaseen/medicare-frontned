using System.Collections;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace MedicalApp.API.Helpers
{
    /// <summary>
    /// Adds optional pagination to list endpoints without changing the response shape.
    /// Query: page (default 1), pageSize (default 50, max 100).
    /// The body is still ApiResponse with a data array; totals are sent in the headers
    /// X-Total-Count, X-Page, X-Page-Size and X-Total-Pages.
    /// Note: the page is cut from the service result, so this limits response size,
    /// not the database work done by the query.
    /// </summary>
    [AttributeUsage(AttributeTargets.Method)]
    public class PaginatedAttribute : ActionFilterAttribute
    {
        public const int DefaultPageSize = 50;
        public const int MaxPageSize = 100;

        public override void OnActionExecuted(ActionExecutedContext context)
        {
            if (context.Result is not ObjectResult obj || obj.Value == null) return;

            var dataProp = obj.Value.GetType().GetProperty("Data");
            if (dataProp?.GetValue(obj.Value) is not IList list) return;

            var q = context.HttpContext.Request.Query;
            int page = int.TryParse(q["page"], out var p) && p > 0 ? p : 1;
            int pageSize = int.TryParse(q["pageSize"], out var ps) && ps > 0 ? Math.Min(ps, MaxPageSize) : DefaultPageSize;

            int total = list.Count;
            var itemType = list.GetType().IsGenericType ? list.GetType().GetGenericArguments()[0] : typeof(object);
            var slice = (IList)Activator.CreateInstance(typeof(List<>).MakeGenericType(itemType))!;
            for (int i = (page - 1) * pageSize; i < Math.Min(total, page * pageSize); i++)
                slice.Add(list[i]);

            dataProp.SetValue(obj.Value, slice);

            var h = context.HttpContext.Response.Headers;
            h["X-Total-Count"] = total.ToString();
            h["X-Page"] = page.ToString();
            h["X-Page-Size"] = pageSize.ToString();
            h["X-Total-Pages"] = ((total + pageSize - 1) / pageSize).ToString();
        }
    }
}
