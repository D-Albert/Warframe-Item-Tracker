$(document).ready (function () {
	resetFilters();
	//sortPrimes ("Name");
	sortPrimes ("Components");
	$("#filterBox").focus();
	addNewComponentLine("addNew");
	
	//Listen for hotkeys:
	document.onkeyup = function (e) {
		//console.log ("Key pressed: " + e.key);
		
		if (e.key == "Escape") {
			//Go to the filter box and also clear it.
			clearFilterBox();
		}
	};
});


//Functions for the display of the list of primes:
//-------- -------- -------- -------- -------- -------- -------- -------- 

//Handles when the user checks or unchecks one of the checkboxes for the components of a particular item.
function componentCheckboxClick (triggeringCheckbox) {
	
	//We'll just do +1 or -1 based on whether the checkbox is currently checked.
	let change = (triggeringCheckbox.is(":checked")) ? 1 : -1;
	
	let item = triggeringCheckbox.attr("itemName");
	let component = triggeringCheckbox.attr("componentName");
	
	//We'll just use the onclick function for the + / - buttons for consistency.
	plusMinusButtonClick(item, component, change);
}


//Displays the list of primes.
function displayPrimes () {
	let ret = "";
	
	//Collect the filter indicators here.
	let filterText = $("#filterBox").val();
	let ownedFilter = $("input[name='ownedToggle']:checked").val();
	let BPfilter = $("input[name='haveBPToggle']:checked").val();
	let vaultedFilter = $("input[name='vaultedToggle']:checked").val();
	let resurgenceFilter = $("input[name='resurgenceToggle']:checked").val();
	let incompleteFilter = $("input[name='incompleteToggle']:checked").val();
	//Radio selectors:
		//1 is show only stuff where it's true.
		//-1 is show only stuff where it's false.
		//0 is show all.
	
	//Generate the HTML for the table, one row at a time.
	let oddRow = true;
	for (let a = 0; a < info.length; a++) {
		//Pull out the information for this prime for comparing against the filters.
		let name = info[a]["Name"];
		if (!name) {
			//We're not going to display primes without names.
			continue;
		}
		
		//Compare this prime against the filters.
		if (filterText && !name.toLowerCase().includes (filterText.toLowerCase())) {
			//console.log ("Filter text " + filterText + " does not match name " + name);
			continue;
		}
		if ((ownedFilter == 1 && !info[a]["IsOwned"]) || (ownedFilter == -1 && info[a]["IsOwned"])) {
			//log something?
			continue;
		}
		if ((BPfilter == 1 && !info[a]["Blueprint"]) || (BPfilter == -1 && info[a]["Blueprint"])) {
			//log something?
			continue;
		}
		if ((vaultedFilter == 1 && !info[a]["IsVaulted"]) || (vaultedFilter == -1 && info[a]["IsVaulted"])) {
			//log something?
			continue;
		}
		if ((resurgenceFilter == 1 && !info[a]["IsResurgence"]) || (resurgenceFilter == -1 && info[a]["IsResurgence"])) {
			//log something?
			continue;
		}
		if ((incompleteFilter == 1 && getNumMissingForPrime(info[a]) >= 0) || (incompleteFilter == -1 && getNumMissingForPrime(info[a]) < 0)) {
			//log something?
			continue;
		}
		
		//If we get this far, we're good to display this item.
		ret += displayOneRow(info[a], oddRow);
		oddRow = !oddRow;
	}
	
	//Put this HTML we just generated into the page.
	$("#primesList > tbody").html (ret);
}


//Returns the HTML necessary for displaying one row of the list of primes.
function displayOneRow (rowInfo, isOdd) {
	//console.log ("displayOneRow (info, "+(isOdd ? "odd" : "even")+")");
	//console.log (JSON.stringify (rowInfo));
	
	let name = rowInfo["Name"];
	let nameWithoutSpaces = nameWithoutSpecialChars(name);
	let owned = rowInfo["IsOwned"];
	if (owned === "false") {
		owned = false;
	} else if (owned === "true") {
		owned = true;
	}
	let BPCount = rowInfo["Blueprint"];
	if (BPCount === "false") {
		BPCount = 0;
		//Special case: this used to be a boolean but we converted it to an int.
		//to do: not needed anymore?
	} else if (BPCount === "true") {
		BPCount = 1;
	} else if (rowInfo["Blueprint"]) {
		BPCount = rowInfo["Blueprint"];
	//} else {
	//	//log something?
	//	BPCount = 0;
	}
	let vaulted = rowInfo["IsVaulted"];
	if (vaulted === "false") {
		vaulted = false;
	} else if (vaulted === "true") {
		vaulted = true;
	}
	let resurgence = rowInfo["IsResurgence"];
	if (resurgence === "false") {
		resurgence = false;
	} else if (resurgence === "true") {
		resurgence = true;
	}
	
	ret = "<tr class='" + (isOdd ? "oddRow" : "evenRow") + "' id='"+nameWithoutSpaces+"'>";
	
	//Prime's name
	ret += "<td class='primeName'>" + (name ? name : "aaa") + "</td>";
	
	//Does the user have the prime?
	ret += "<td class='primeHave'><input type='checkbox' class='primeHave' " + (owned ? "checked=checked" : "") + " onclick='saveUpdateToPrime(\""+name+"\")' /></td>";
	
	//Does the user have the blueprint?
	let BPOwnedClass = "BPUnowned";
	if (owned || BPCount > 0) {
		BPOwnedClass = "BPOwned";
	}
	ret += "<td class='primeHaveBP "+BPOwnedClass+"'>"+BPCount+" "+
		"<span class='componentButtonsWrapper'>" +
			" <input type='button' value='+' onclick='plusMinusButtonClick(\""+name+"\", \"BP\", 1)' />" +
			" <input type='button' value='-' onclick='plusMinusButtonClick(\""+name+"\", \"BP\", -1)' />"+
		"</span>"+
	"</td>";
	
	//The prime's components
	//For each one: [name]: [owned] / [needed] [+ button] [- button]
	ret += "<td class='components'>";
	if (rowInfo["Components"].length == 0) {
		//If there's nothing here to display, we'll slap something down to make grey to fit the 'missing things get grey backgrounds' bit.
		//Put &nbsp; in them so there's something there to make it take up space. Otherwise, it has 100% width and 0 height.
		ret += "<div class='componentUndefined'>&nbsp;</div>";
	}
	for (let a = 0; a < rowInfo["Components"].length; a++) {
		let thisComponent = rowInfo["Components"][a];
		let componentName = thisComponent.Name;
		let componentNameWithoutSpaces = nameWithoutSpecialChars(componentName);
		let needed = thisComponent.Needed;
		let numOwned = (thisComponent.Owned) ? thisComponent.Owned : 0;
		
		//We want to be able to color-code these rows based on whether the user has everything needed.
		let completionClass = "";
		if (owned) {
			//If we already have the thing, we don't need more of it.
			completionClass = "componentComplete";
		} else if (needed <= 0) {
			completionClass = "componentUndefined";
		} else if (numOwned >= needed) {
			completionClass = "componentComplete";
		} else {
			completionClass = "componentIncomplete";
		}
		
		ret += "<div class='componentLine "+componentNameWithoutSpaces+" "+completionClass+"' componentName='"+componentName+"' ownedValue="+numOwned+"><span class='componentNameWrapper'>";
			//First, we'll put in one checkbox per number needed copy of this.
			//Check them as appropriate based on the number owned.
			ret += componentName+":</span> <span class='componentCheckboxWrapper'>";
			if (owned) {
				//Just display the quantities owned / needed without checkboxes.
				ret += numOwned + " / " + needed;
			} else {
				//Display the checkboxes for tracking the number of copies needed.
				for (let componentCount = 1; componentCount <= needed; componentCount++) {
					ret += "<input type='checkbox' class='componentCheckbox' onclick='componentCheckboxClick($(this));' itemName=\""+name+"\" componentName=\""+componentName+"\" ";
					if (numOwned >= componentCount) {
						ret += "checked=checked";
					}
					ret += "/>";
				}
			}
			ret += "</span>";
			
			//Then we put in a display for extra copies, complete with +/- buttons.
			if (owned) {
				ret +=
					"<span class='componentButtonsWrapper'>" +
						" <input type='button' value='+' onclick='plusMinusButtonClick(\""+name+"\", \""+componentName+"\", 1)' />" +
						" <input type='button' value='-' onclick='plusMinusButtonClick(\""+name+"\", \""+componentName+"\", -1)' />"+
					"</span>";
			} else {
				ret +=
					"<span class='componentButtonsWrapper'> + " + ((numOwned - needed >= 0) ? (numOwned - needed) : 0) +
						" <input type='button' value='+' onclick='plusMinusButtonClick(\""+name+"\", \""+componentName+"\", 1)' />" +
						" <input type='button' value='-' onclick='plusMinusButtonClick(\""+name+"\", \""+componentName+"\", -1)' />"+
					"</span>";
			}
		ret += "</div>";
		
	}	//For each component
	ret += "</td>";
	
	//Is the prime vaulted?
	ret += "<td class='primeVaulted'><input type='checkbox' class='primeVaulted' " + (vaulted ? "checked=checked" : "") + " onclick='saveUpdateToPrime(\""+name+"\")' /></td>";
	
	//If vaulted, is the prime in resurgence?
	ret += "<td class='primeResurgence'><input type='checkbox' class='primeResurgence' " + (resurgence ? "checked=checked" : "") + " onclick='saveUpdateToPrime(\""+name+"\")' /></td>";
	
	//Controls for this prime.
	let craftText = (canCraftPrime(name)) ? "" : "disabled=disabled";
	ret += "<td class='primeRowControls'>"+
		"<input type='button' class='primeCraft' value='Craft' onclick='craftPrime(\""+name+"\")' "+craftText+" />"+
		"<input type='button' class='primeEdit' value='Edit' onclick='editPrime(\""+name+"\")' />"+
		"<input type='button' class='primeDelete' value='X' onclick='deletePrime(\""+name+"\")' />"+
	"</td>";
	
	ret += "</tr>";
	
	return ret;
}


//Handles the + and - buttons next to each component in the main list, as well as the ones for the BPs.
function plusMinusButtonClick (prime, component, change) {
	//console.log ("plusMinusButtonClick ("+prime+", "+component+", "+change+")");
	
	//Find this component in this prime and update the number owned.
	for (let a = 0; a < info.length; a++) {
		if (info[a]["Name"] != prime) {
			continue;
		}
		
		if (component == "BP") {
			//This is for the blueprint, we can just change it.
			
			//Grab the current value and make sure it's an integer.
			//We'll default to 0 because we want to keep things moving.
			//Note that this has the downside of potentially overwriting the user's data.
				//On the other hand, if it gets to that point the data was probably already gone.
			let currentVal = info[a]["Blueprint"];
			currentVal = convertToInteger(currentVal, 0);
			
			//Now that we're reasonably confident that we have an integer value, we'll change it based on the button pressed.
			let newVal = currentVal + change;
			if (newVal < 0) {
				//Can't have a negative number of BPs.
				newVal = 0;
			}
			info[a]["Blueprint"] = newVal;
		} else {
			//This is a component, find it.
			for (let b = 0; info[a] && b < info[a]["Components"].length; b++) {
				if (info[a]["Components"][b]["Name"] == component) {
					
					//We've found it.
					info[a]["Components"][b]["Owned"] = Math.floor (info[a]["Components"][b]["Owned"]) + change;
					
					//Prevent the Owned count from being below 0. We're not going to track debts in this utility.
					if (info[a]["Components"][b]["Owned"] < 0) {
						info[a]["Components"][b]["Owned"] = 0;
					}
					
					//We're done with these loops.
					b = info[a]["Components"].length;
					a = info.length;
				}
			}
		}
	}	//For each item.
	
	//Update the display to reflect the new information.
	displayPrimes();
	
	//Send this new info to the server.
	saveUpdateToPrime(prime);
}



//Functions for the filter stuff and controls.
//-------- -------- -------- -------- -------- -------- -------- -------- 

var filterBoxTimer = false;
var sortCol = "Init";
var sortAsc = true

//Compares 2 components for the array.sort(comparatorFunction) function.
function compareComponents (left, right) {
	if ("Name" in left && "Name" in right) {
		//This should be the only one that triggers.
		//They both have names, so we compare the names.
		if (left.Name < right.Name) {
			return -1;
		} else if (left.Name > right.Name) {
			return 1;
		} else {
			return 0;
		}
	} else {
		//Either or both of them are missing their name field entirely.
		console.log ("Error: one or more components do not have names.");
		console.log (JSON.stringify (left));
		console.log (JSON.stringify (right));
		return 0;
	}
}


//Compares 2 primes for the array.sort(comparatorFunction) function.
function comparePrimes (left, right) {
	//Get some basic info ready that a couple of these use.
	let leftMissing = getNumMissingForPrime(left);
	let rightMissing = getNumMissingForPrime(right);
	let leftComplete = (leftMissing < 0) ? false : true;
	let rightComplete = (rightMissing < 0) ? false : true;
	
	//If we're doing a smart sort:
		//Basic order:
			//Ready-to-craft
			//Missing pieces
			//Already crafted
			//Incomplete spec
		//Then do the indicated sort within those categories.
	let smartSort = $("#smartSortCheckbox").is(":checked");
	if (smartSort) {
		//Primes with incomplete specs (no components or components with 'needed' field of 0) go to the very bottom.
		if (leftComplete && !rightComplete) {
			return -1;
		} else if (!leftComplete && rightComplete) {
			return 1;
		}
		
		//If a prime has already been crafted, it goes toward the bottom.
		if (left["IsOwned"] && !right["IsOwned"]) {
			return 1;
		} else if (!left["IsOwned"] && right["IsOwned"]) {
			return -1;
		}
		
		//If a prime is ready to craft, it goes to the top.
		if (leftMissing == 0 && rightMissing > 0) {
			return -1;
		} else if (leftMissing > 0 && rightMissing == 0) {
			return 1;
		}
	}
	
	//Now we do the regular sorting.
	if (sortCol == "Name") {
		//Sort by name.
		let ret = comparePrimesByName(left, right);
		if (!sortAsc) {
			ret *= -1;
		}
		return ret;
	//-------- -------- -------- -------- -------- -------- -------- -------- 
	} else if (sortCol == "Owned") {
		//Sort by whether the primes are owned, break ties by name.
		if (left["IsOwned"] && !right["IsOwned"]) {
			return (sortAsc) ? -1 : 1;
		} else if (!left["IsOwned"] && right["IsOwned"]) {
			return (sortAsc) ? 1 : -1;
		}
		
		//They're either both owned or both not owned. Sort by name instead.
		return comparePrimesByName(left, right);
		//We won't reverse the name sorting, so we won't check sortAsc.
	//-------- -------- -------- -------- -------- -------- -------- -------- 
	} else if (sortCol == "HaveBP") {
		if (left["Blueprint"] > 0 && right["Blueprint"] <= 0) {
			return (sortAsc) ? -1 : 1;
		} else if (left["Blueprint"] <= 0 && right["Blueprint"] > 0) {
			return (sortAsc) ? 1 : -1;
		}
		
		//Break ties by name asc.
		return comparePrimesByName(left, right);
	//-------- -------- -------- -------- -------- -------- -------- -------- 
	} else if (sortCol == "Components") {
		//Sort by number of items (main BP + components) that aren't owned.
		//Top will be primes that can be crafted, then primes that are only missing 1 item, etc.
		//Already-owned and incomplete primes get sorted to the bottom.
		
		//Primes that have incomplete data get sorted to the bottom regardless of the sort direction.
		//First, we need to check if they're complete.
		//We'll also count how many things they're missing in the process.
		
		if (leftComplete && !rightComplete) {
			return -1;
		} else if (!leftComplete && rightComplete) {
			return 1;
		}
				
		//Primes that are already owned get sorted to the bottom regardless of sort direction.
		if (left["IsOwned"] && !right["IsOwned"]) {
			return 1;
		} else if (!left["IsOwned"] && right["IsOwned"]) {
			return -1;
		}
		
		//Now we need to look at the number of missing items and sort by that.
		if (leftMissing < rightMissing) {
			return (sortAsc) ? -1 : 1;
		} else if (leftMissing > rightMissing) {
			return (sortAsc) ? 1 : -1;
		}
		
		//Break ties by name asc.
		return comparePrimesByName(left, right);
	//-------- -------- -------- -------- -------- -------- -------- -------- 
	} else if (sortCol == "Vaulted") {
		if (left["IsVaulted"] && !right["IsVaulted"]) {
			return (sortAsc) ? -1 : 1;
		} else if (!left["IsVaulted"] && right["IsVaulted"]) {
			return (sortAsc) ? 1 : -1;
		}
		
		//Break ties by name asc.
		return comparePrimesByName(left, right);
	//-------- -------- -------- -------- -------- -------- -------- -------- 
	} else if (sortCol == "Resurgence") {
		if (left["IsResurgence"] && !right["IsResurgence"]) {
			return (sortAsc) ? -1 : 1;
		} else if (!left["IsResurgence"] && right["IsResurgence"]) {
			return (sortAsc) ? 1 : -1;
		}
		
		//Break ties by name asc.
		return comparePrimesByName(left, right);
	//-------- -------- -------- -------- -------- -------- -------- -------- 
	} else {
		//Something has gone wrong, just sort by name.
		return comparePrimesByName(left, right);
	}
}


//Compares 2 primes by name for sorting purposes.
//Returns 1 if the first one goes after the second, or -1 if the first one goes before the second.
//It shouldn't be possible for them to have the same name, but it will return 0 in that case.
function comparePrimesByName (left, right) {
	if (left["Name"] < right["Name"]) {
		return -1;
	} else if (left["Name"] > right["Name"]) {
		return 1;
	} else {
		return 0;
	}
}


//Empty the text in the filter box and reset it.
function clearFilterBox(redraw = true) {
	if (filterBoxTimer) {
		clearTimeout(filterBoxTimer);
		filterBoxTimer = false;
	}
	
	$("#filterBox").val("");
	$("#filterBox").focus();
	
	if (redraw) {
		displayPrimes();
	}
}


//Updates the visual displays on the column headers to properly indicate sort column and direction.
function displaySortInfo () {
	//First, we remove any preexisting sorting indicators.
	$(".sortAsc").removeClass("sortAsc");
	$(".sortDesc").removeClass("sortDesc");
	
	let classToAdd = (sortAsc) ? "sortAsc" : "sortDesc";
	
	//Now we add the appropriate sort indicator to the appropriate column.
	if (sortCol == "Name") {
		$("#nameColumnHeader").addClass(classToAdd);
	} else if (sortCol == "Owned") {
		$("#ownedColumnHeader").addClass(classToAdd);
	} else if (sortCol == "HaveBP") {
		$("#haveBPColumnHeader").addClass(classToAdd);
	} else if (sortCol == "Components") {
		$("#componentsColumnHeader").addClass(classToAdd);
	} else if (sortCol == "Vaulted") {
		$("#vaultedColumnHeader").addClass(classToAdd);
	} else if (sortCol == "Resurgence") {
		$("#resurgenceColumnHeader").addClass(classToAdd);
	} else {
		//Unknown column.
		console.log ("Error: cannot indicate sorting by unsupported column " + sortCol);
	}
}



//Add a delay between when the user types something into the filter box and when we filter, so we don't get a bunch of rapid-fire redraws while the user is still typing.
//Note that this triggers on any key press while in there, including things like Shift and Ctrl.
	//This isn't entirely desirable, but it's not enough of a problem to warrant changing.
function filterBoxDelay () {
	//We'll set this here so it's easy to customize.
	//Number of milliseconds to delay before triggering the filter.
	//Default length: 300ms.
	let timerlength = 300;
	
	if (filterBoxTimer) {
		//There's already a timer going, we'll replace it.
		clearTimeout(filterBoxTimer);
		filterBoxTimer = false;
	}
	
	//Now set a (new?) timer.
	filterBoxTimer = setTimeout (function () {
		filterBoxTimer = false;
		displayPrimes();
	}, 300);
}


//Returns the number of missing items (components and/or blueprint) for the provided prime.
//If the prime is incomplete (no components or 1+ components have 0 needed), returns -1.
function getNumMissingForPrime (primeInfo) {
	let missing = (primeInfo["Blueprint"]) ? 0 : 1;
	
	if (primeInfo["Components"].length == 0) {
		return -1;
	}
	
	for (let a = 0; a < primeInfo["Components"].length; a++) {
		let needed = primeInfo["Components"][a]["Needed"];
		let owned = primeInfo["Components"][a]["Owned"];
		
		if (needed <= 0) {
			return -1;
		}
		
		if (owned < needed) {
			missing += needed - owned;
		}
	}
	
	return missing;
}


//Used so that someone clicking on the label for a radio selector triggers the radio selector.
//Also triggers the onclick that would otherwise be on the radio selector.
function radioClick (radioSelector, redraw = true) {
	$("#"+radioSelector).prop ("checked", "checked");
	if (redraw) {
		displayPrimes();
	}
}


//Resets the filters in the controls area to the default.
function resetFilters() {
	clearFilterBox(false);
	
	radioClick("ownedToggleAll", false);
	radioClick("haveBPToggleAll", false);
	radioClick("vaultedToggleAll", false);
	radioClick("resurgenceToggleAll", false);
	radioClick("incompleteToggleAll", false);
	
	displayPrimes();
}


//Sorts the list of primes.
function sortPrimes (column = false) {
	if (column == false) {
		//We're not actually changing the sort column or direction.
	} else if (column == sortCol) {
		//We're going to reverse the sort direction instead of changing the column.
		sortAsc = !sortAsc;
	} else {
		//We're changing the column to something else.
		sortCol = column;
		sortAsc = true;
	}
	
	//Sort the list of items.
	info.sort(comparePrimes);
	
	//Now we'll sort the list of components in each item.
	for (let a = 0; a < info.length; a++) {
		info[a]["Components"].sort(compareComponents);
	}
	
	//Update the display.
	displaySortInfo();
	displayPrimes();
}


//Functions relating to the area for inputting new primes.
//-------- -------- -------- -------- -------- -------- -------- -------- 

//Adds a new line for component info to the 'add a new prime' section.
function addNewComponentLine (target) {
	if (target != "addNew" && target != "edit") {
		//Improper target.
		console.log ("Error: unsupported target "+target);
		return false;
	}
	
	//We need to figure out how many rows are already present, so we can number the next one (that + 1).
	let numRows = $("."+target+"Component").length;
	let thisRowNum = numRows + 1;
	
	//Start building the HTML.
	let line =
		"<div class='"+target+"Component component"+thisRowNum+"'>"+
			"Name: <input type='text' class='nameBox' onkeyup='maybeAddNewComponentLine(\""+target+"\")' /> ";
	if (target == "edit") {
		//Put in a hidden display for the currently owned figure, in case the user changes the name.
		line += "<input type='hidden' class='ownedDisplay' value=0 />";
	}
	
	line += 
			"Needed: <span class='neededDisplay' value=0>0</span> " +
			"<input type='button' value='+' onclick='plusMinusButtonAddNew("+thisRowNum+", \"needed\", 1)' /> " +
			"<input type='button' value='-' onclick='plusMinusButtonAddNew("+thisRowNum+", \"needed\", -1)' /> " +
		"</div>";
	
	$("#"+target+"ComponentsWrapper").append (line);
}


//Checks whether this needs a new component line in the 'add a new prime' area and, if yes, adds one.
function maybeAddNewComponentLine(target) {
	if (target != "addNew" && target != "edit") {
		//Improper target.
		console.log ("Error: unsupported target "+target);
		return false;
	}
	
	let numRows = $("."+target+"Component").length;
	for (let a = 1; a <= numRows; a++) {
		if (!$("."+target+"Component.component"+a+" > .nameBox").val()) {
			//This box is empty, therefore we don't need another.
			return;
		}
	}
	
	//If we get here, all the name boxes have something in them.
	addNewComponentLine(target);
}


//Handles adding the plus and minus buttons in the 'add new' and 'editing' areas.
function plusMinusButtonAddNew (rowNum = 1, ownedNeeded = "owned", change = 1) {
	//console.log ("plusMinusButtonAddNew ("+rowNum+", "+ownedNeeded+", "+change+")");
	//console.log ($(".component"+rowNum).html());
	
	let display = $(".component"+rowNum+" > ."+ownedNeeded+"Display");
	
	let currentValue = display.attr ("value");
	
	let val = Math.floor(currentValue) + Math.floor(change);
	//We run Math.floor() on both of these to make it clear that this is supposed to be math, not string concatenation.
	//Otherwise, we end up with values like "01"
	if (val < 0) {
		val = 0;
	}
	
	display.html (val);
	display.attr("value", val);
}


//Collects the data entered into the "Add New Prime" area and uploads it to the server.
function saveNewPrime () {
	
	//First, we collect info from the fields in this section.
	let name = $("#addNewName").val();
	let isOwned = $("#addNewOwned").is(":checked");
	let BPCount = 0;
	let isVaulted = $("#addNewVaulted").is(":checked");
	let isResurgence = $("#addNewResurgence").is(":checked");
	let components = [];
	for (let a = 1; a <= $(".addNewComponent").length; a++) {
		let rowname = "component"+a;
		
		let thisComponent = {};
		thisComponent.Name = $(".addNewComponent."+rowname+" > .nameBox").val();
		if (!thisComponent.Name) {
			//We require a name.
			continue;
		}
		thisComponent.Owned = 0;
		thisComponent.Needed = $(".addNewComponent."+rowname+" > .neededDisplay").html();
		
		components.push (thisComponent);
	}
	
	//Now we check if there's already a prime by that name.
	for (let a = 0; a < info.length; a++) {
		if (info[a]["Name"] == name) {
			displayFeedback("Error: there is already an item with the name "+name);
			return;
		}
	}
	
	let newobj = {
		"Name": name,
		"IsOwned": isOwned,
		"Blueprint": BPCount,
		"Components": components,
		"IsVaulted": isVaulted,
		"IsResurgence": isResurgence
	};
	
	//It's not already in there, so we'll add it.
	info.push (newobj);
	
	//Upload the new item.
	$.ajax ({
		url: "ajax.php",
		method: "POST",
		data: {Action: "Save", Info: newobj},
		success: function (response) {
			//console.log ("AJAX call completed, response is " + JSON.stringify (response));
			if (response.toLowerCase() == "success") {
				displayFeedback ("Item "+name+" saved successfully.");
			} else {
				displayFeedback (response);
			}
		}
	});
	
	//Clear out the inputs to make room for a new new prime.
	$("#addNewName").val("");
	
	$("#addNewOwned").prop("checked", false);
	$("#addNewBP").prop("checked", false);
	$("#addNewVaulted").prop("checked", false);
	$("#addNewResurgence").prop("checked", false);
	
	//Clear out the components area, and then add a new, blank line to replace what we got rid of.
	$("#addNewComponentsWrapper").html ("");
	addNewComponentLine("addNew");
	
	//Now we sort the list and then trigger a redraw.
	sortPrimes(false);
	displayPrimes();
}


//Handles opening and closing the section for adding new primes.
function toggleAddNewSection() {
	if ($("#addNewSection").is(":visible")) {
		//It's open, close it.
		$("#addNewSection").hide();
		$("#addNewPrimeButton").val("Add New Prime");
	} else {
		//It's closed, open it.
		$("#addNewSection").show();
		$("#addNewPrimeButton").val("Cancel Adding");
		$("#addNewName").focus();
	}
}


//Functions for editing/deleting/etc primes.
//-------- -------- -------- -------- -------- -------- -------- -------- 

//Centers the editing popup within the browser window.
function centerEditingPopup () {
	let popup = $("#editingPopup");
	if (!popup) {
		return;
	}
	let popupWidth = $("#editingPopup").outerWidth();
	let popupHeight = $("#editingPopup").outerHeight();
	
	let screenWidth = window.innerWidth;
	let screenHeight = window.innerHeight;
	
	//Position the popup.
	if (screenWidth < popupWidth) {
		//The window is narrower than the popup, so we'll put the popup at the edge of the screen.
		popup.css ("left", 0);
	} else {
		//Position the popup normally.
		popup.css ("left", (screenWidth  - popupWidth)  / 2);
	}
	if (screenHeight < popupHeight) {
		//The window is shorter than the popup, so we'll put the popup at the top of the screen.
		popup.css ("top", 0);
	} else {
		//Position the popup normally.
		popup.css ("top",  (screenHeight - popupHeight) / 2);
	}
}

//Closes the popup window for editing a prime.
//Does not do anything to save whatever changes were made while the popup was open.
function closePrimeEditingMode () {
	//Get rid of the editing popup.
	$("#editingPopup").remove();
	$("#editingOverlay").remove();
	
	//Remove the code centering the popup.
	window.removeEventListener("resize", centerEditingPopup);
}


//Triggers the deletion of one of the primes.
function deletePrime (primeName) {
	//First we ask for confirmation, because this is permanent.
	if (!confirm ("Are you sure you want to delete this prime? This action cannot be undone.")) {
		//console.log ("Prime deletion cancelled by user.");
		return;
	}
	
	//Tell the server to delete this.
	$.ajax ({
		url: "ajax.php",
		method: "POST",
		data: {Action: "Delete", Info: primeName},
		success: function (response) {
			//console.log ("AJAX call completed, response is " + JSON.stringify (response));
			if (response.toLowerCase() == "success") {
				$("#feedbackArea").html ("Item "+primeName+" deleted successfully.");
				console.log ("Item "+primeName+" deleted successfully.");
			} else {
				$("#feedbackArea").html (response);
			}
		},
		error: function (one, two, three) {
			console.log ("Error deleting item: " + one);
			console.log ("Error deleting item: " + two);
			console.log ("Error deleting item: " + three);
		}
	});
	
	//While that's going on, we'll remove this from the list.
	for (let a = 0; a < info.length; a++) {
		if (info[a]["Name"] == primeName) {
			info.splice(a, 1);
		}
	}
	
	//Then trigger a page redraw.
	displayPrimes();
}


//Switches a prime's entry in the list to make it editable.
function editPrime (primeName) {
	console.log ("Editing "+primeName);
	
	//Retrieve this prime's current info so we can populate the inputs properly.
	let prime = info[getPrimeByName(primeName)];
	let name = primeName;
	let owned = (prime["IsOwned"]) ? "checked=checked" : "";
	let vaulted = (prime["IsVaulted"]) ? "checked=checked" : "";
	let resurgence = (prime["IsResurgence"]) ? "checked=checked" : "";
	
	//Create and display the overlay.
	let overlay = "<div id='editingOverlay' onclick='closePrimeEditingMode()' ></div>";
	$("body").append(overlay);
		
	//Create an display a popup for editing the item.
	let popup =
		"<div id='editingPopup'>" +
			"Name: <input type='text' id='editName' value='"+name+"' /><br />"+
			"Owned: <input type='checkbox' id='editOwned' "+owned+" /><br />"+
			"Components: <div id='editComponentsWrapper'></div>"+
			"Is Vaulted: <input type='checkbox' id='editVaulted' "+vaulted+" /><br />"+
			"Is in Resurgence: <input type='checkbox' id='editResurgence' "+resurgence+" /><br />"+
			"<input type='button' value='Save' onclick='saveAndCloseEditingMode(\""+name+"\")' />"+
			"<input type='button' value='Cancel Editing' onclick='closePrimeEditingMode()' />"+
		"</div>";
	
	//Show it.
	$("body").append(popup);
	
	//Keep the editing popup centered within the window.
	window.addEventListener("resize", centerEditingPopup);
	
	//Now we add and populate the components lines.
	//We do this here so we can use the same functions as elsewhere.
	addNewComponentLine ("edit");
	
	//There seems to be some sort of caching going on, so we're going to force this to a value of 0.
	//Later we'll use this function to increase it to whatever's displayed.
	//to do: replace this with something more elegant.
	let temp = $(".component1 > .neededDisplay").attr("value");
	for (let a = 0; a < temp / 1000; a++) {
		plusMinusButtonAddNew(1, "needed", -1000);
	}
	
	for (let a = 0; a < prime["Components"].length; a++) {
		//Popoulate the currently-last line (the blank one for adding a new component):
		$(".editComponent.component"+(a+1)+" > .nameBox").val (prime["Components"][a]["Name"]);
		$(".editComponent.component"+(a+1)+" > .ownedDisplay").val (prime["Components"][a]["Owned"]);
		plusMinusButtonAddNew(a+1, "needed", prime["Components"][a]["Needed"]);
		
		//Add a new blank line at the end.
		maybeAddNewComponentLine ("edit");
	}
	
	centerEditingPopup();
}


//Gets the current state of the specified prime.
function getCurrentInfoForPrime (primeName) {
	let index = getPrimeByName(primeName);
	if (index === false) {
		console.log ("Error: prime "+primeName+" does not exist.");
		return;
	}
	
	let nameWithoutSpaces = nameWithoutSpecialChars(primeName);
	
	//Checkboxes
	let owned = $("#"+nameWithoutSpaces+" input.primeHave").is(":checked");
	let vaulted = $("#"+nameWithoutSpaces+" input.primeVaulted").is(":checked");
	let resurgence = $("#"+nameWithoutSpaces+" input.primeResurgence").is(":checked");
	
	//BP count
	let BPCount = info[index]["Blueprint"];
	
	//Components
	let components = info[index]["Components"];
	//The info variable should be up to date, given how editing / etc works on them.
	
	let ret = {
		Name: primeName,
		IsOwned: owned,
		Blueprint: BPCount,
		IsVaulted: vaulted,
		IsResurgence: resurgence,
		Components: components
	};
	
	return ret;
}


//Saves the edited version of whichever prime is open in editing mode, then closes the editing popup.
function saveAndCloseEditingMode (originalName) {
	//Retrieve the info from the form.
	let name = $("#editName").val();
	if  (!name) {
		displayFeedback("Error: cannot save item with no name.");
		console.log ("Error: cannot save item with no name.");
		return;
	}
	let owned = $("#editOwned").is(":checked");
	let vaulted = $("#editVaulted").is(":checked");
	let resurgence = $("#editResurgence").is(":checked");
	let components = [];
	for (let a = 1; a <= $(".editComponent").length; a++) {
		let rowname = "component"+a;
		
		let thisComponent = {};
		thisComponent.Name = $(".editComponent."+rowname+" > .nameBox").val();
		if (!thisComponent.Name) {
			//We require a name.
			continue;
		}
		thisComponent.Owned = $(".editComponent."+rowname+" > .ownedDisplay").val();
		thisComponent.Needed = $(".editComponent."+rowname+" > .neededDisplay").html();
		
		components.push (thisComponent);
	}
	
	//We'll make sure the list of components is properly sorted before sending this off to the DB.
	components.sort(compareComponents);
	
	//Grab the existing version of this item to pull things from.
	let oldinfo = getCurrentInfoForPrime(originalName);
	let numBPs = (oldinfo["Blueprint"] || oldinfo["Blueprint"] === 0) ? oldinfo["Blueprint"] : 0;
	
	//Combine the stuff into the format the server will expect.
	let newobj = {
		"Name": name,
		"IsOwned": owned,
		"Blueprint": numBPs,
		"Components": components,
		"IsVaulted": vaulted,
		"IsResurgence": resurgence
	};
	
	//Now we update the local copy of this prime's info.
	let indexToOverwrite = false;
	if (name == originalName) {
		//The name is unchanged, so it doesn't matter which we use.
		indexToOverwrite = getPrimeByName(name);
		if (indexToOverwrite === false) {
			displayFeedback("Error: could not find item to update.");
			return;
		}
	} else {
		//The name has changed, so we expect to be deleting the record under originalName and inserting it under name.
		let oldIndex = getPrimeByName(originalName);
		let newIndex = getPrimeByName(name);
		if (oldIndex && !newIndex) {
			//This is what we want.
			//There's an entry under the old name, and the new name is available.
			indexToOverwrite = oldIndex;
		} else if (oldIndex && newIndex) {
			//We found entries to overwrite under both names.
			if (oldIndex == newIndex) {
				//They're both pointing to the same thing. Did the user just change the capitalization?
				//We can proceed.
				indexToOverwrite = oldIndex;
			} else {
				//They're different. We don't know which one (or maybe both?) is valid, so we'll just quit.
				displayFeedback("Error: cannot save item as "+name+" because there is already something with that name.");
				return;
			}
		} else if (!oldIndex) {
			//This shouldn't be possible.
			//There's no original entry to overwrite.
			
			//to do: decide what to do here.
			//for now, we'll just quit.
			return;
		}
	}
	
	//If we get here, we're ready to overwrite indexToOverwrite with this new data.
	//We'll just overwrite the existing index.
	info[indexToOverwrite] = newobj;
	
	//The changes we're saving may have changed this item's spot in the list, so we'll sort again.
	sortPrimes(false);
	
	//Now we tell the server about this change.
	if (name != originalName) {
		newobj["OldName"] = originalName;
	}
	
	console.log ("Going to save updated info: " + JSON.stringify (newobj));
	
	$.ajax ({
		url: "ajax.php",
		method: "POST",
		data: {Action: "Save", Info: newobj},
		success: function (response) {
			console.log ("Save edits response is " + JSON.stringify (response));
		},
		error: function (one, two, three) {
			console.log ("Error saving edits: " + one);
			console.log ("Error saving edits: " + two);
			console.log ("Error saving edits: " + three);
		}
	});
	
	closePrimeEditingMode();
	sortPrimes(false);
	displayPrimes();
}


//Saves changes to a prime.
//to do: move a bunch of the saving stuff from saveAndCloseEditingMode() to here, then call this from there?
function saveUpdateToPrime (primeName) {
	console.log ("Saving prime: "+primeName);
	//Figure out which prime we're working with.
	let index = getPrimeByName(primeName);
	if (index === false) {
		console.log ("Error: prime "+primeName+" does not exist.");
		return;
	}
	
	//Get current info from HTML.
	let currentInfo = getCurrentInfoForPrime(primeName);
	
	console.log ("Saving updated info: " + JSON.stringify (currentInfo));
	
	//Update the local copy.
	info[index] = currentInfo;
	sortPrimes(false);
	
	//Update the display.
	displayPrimes();
	
	//Tell the server.
	$.ajax ({
		url: "ajax.php",
		method: "POST",
		data: {Action: "Save", Info: currentInfo},
		success: function (response) {
			//console.log ("AJAX call completed, response is " + JSON.stringify (response));
			if (response.toLowerCase() == "success") {
				displayFeedback ("Item "+primeName+" saved successfully.");
			} else {
				displayFeedback (response);
			}
		},
		error: function (one, two, three) {
			displayFeedback ("Error: unable to save item "+primeName);
		}
	});
}


//All other functions, in alphabetical order.
//-------- -------- -------- -------- -------- -------- -------- -------- 

//Returns true or false to indicate whether the user has whatever is required to craft the specified prime.
//In cases of incomplete information, assumes crafting is not possible.
function canCraftPrime (primeName) {
	let index = getPrimeByName(primeName);
	
	if (info[index]["Blueprint"] <= 0) {
		return false;
	}
	
	if (info[index]["Components"].length == 0) {
		//If there aren't any components listed, assume we can't craft this.
		return false;
	}
	
	for (let a = 0; a < info[index]["Components"].length; a++) {
		if (info[index]["Components"][a]["Needed"] == 0) {
			//If we don't know how many of this component the BP needs, assume we can't craft it.
			return false;
		} else if (info[index]["Components"][a]["Owned"] < info[index]["Components"][a]["Needed"]) {
			//We don't have enough of this to craft this one.
			return false;
		}
	}
	
	//If we get this far, we should be able to craft this.
	return true;
}


//Takes in a number, string, etc and returns an integer.
//The returnOnFailure argument determines what it sends back if it's unable to convert the input to an integer.
function convertToInteger (input, returnOnFailure = 0) {
	//Any quick checks to see if we can quit early:
	if (input === "") {
		//We'll treat this as 0.
		console.log ("Converted empty string to 0.");
		return 0;
	}
	
	let type = typeof (input);
	
	if (type == "number") {
		//It's numeric, but we don't know if it's an integer.
		//We'll just chop off any decimal portion and call it a day.
		let ret = Math.trunc(input);
		console.log ("Converted numeric value to "+ret);
		return ret;
	} else if (type == "string") {
		//It's a string, but it might be a numeric string.
		let parsed = parseInt(input);
		if (parsed == NaN) {
			//We don't know what it is.
			console.log ("Error: could not parse non-numeric string "+input);
			return returnOnFailure;
		} else {
			console.log ("Converted numeric string "+input+" to "+parsed);
			return parsed;
		}
	} else if (type == "bigint") {
		//This shouldn't happen, but we'll check for it anyway.
		//It's already an int, so we're done.
		console.log ("Warning: found large integer value "+input);
		return input;
	} else {
		//It's in an unsupported format.
		console.log ("Error: cannot convert "+input+", which is type "+type+" into an integer.");
		return returnOnFailure;
	}
}


//Marks the specified prime as having been crafted, and uses up the BP and components in the process.
function craftPrime (primeName) {
	if (!canCraftPrime (primeName)) {
		console.log ("Error: cannot craft prime "+primeName);
		return;
	}
	
	let index = getPrimeByName(primeName);
	
	//Set the prime to owned.
	info[index]["IsOwned"] = true;
	
	//Assume the user only has one BP.
	info[index]["Blueprint"] -= 1;
	
	//Reduce the numbers of components on-hand by however many the BP takes.
	for (let a = 0; a < info[index]["Components"].length; a++) {
		info[index]["Components"][a]["Owned"] -= info[index]["Components"][a]["Needed"];
	}
	
	//Now we trigger a save and move on.
	$.ajax ({
		url: "ajax.php",
		method: "POST",
		data: {Action: "Save", Info: info[index]},
		success: function (response) {
			//console.log ("AJAX call completed, response is " + JSON.stringify (response));
			if (response.toLowerCase() == "success") {
				displayFeedback ("Item "+primeName+" crafted successfully.");
			} else {
				displayFeedback (response);
			}
		}, error: function (one, two, three) {
			console.log ("Error crafting item: "+one);
			console.log ("Error crafting item: "+two);
			console.log ("Error crafting item: "+three);
		}
	});
	
	//Update the display.
	sortPrimes(false);
	displayPrimes();
}


//Displays the specified text in the feedback area.
function displayFeedback (feedback) {
	$("#feedbackArea").html (feedback);
	$("#feedbackArea").show();
}


//Searches the list of primes and returns the index of the one with the specified name.
//If no such prime exists, returns false instead.
function getPrimeByName (primeName) {
	for (let a = 0; a < info.length; a++) {
		if (info[a]["Name"].toLowerCase() == primeName.toLowerCase()) {
			return a;
		}
	}
	
	//If we get this far, no such prime exists.
	return false;
}


//Replaces several problematic characters with safer alternatives.
//	" "	->	_
//	&	->	and
function nameWithoutSpecialChars(name) {
	let edited = name.replaceAll(" ", "_");
	edited = edited.replaceAll("&", "and");
	
	return edited;
}
